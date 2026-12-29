'use client';

import { useState } from 'react';
import { X, FlaskConical } from 'lucide-react';
import { db } from '../lib/db';
import type { LabDivision, Patient } from '../lib/types';

interface LabOrderEntryModalProps {
  patient: Patient;
  onClose: () => void;
  orderedBy?: string;
}

const TESTS_BY_DIVISION: Record<LabDivision, { name: string; tube: string }[]> = {
  BIOCHEMISTRY: [
    { name: 'Serum Lactate', tube: 'Grey (NaF/Oxalate)' },
    { name: 'BMP (Na/K/Cl/HCO3/BUN/Cr)', tube: 'Gold / SST' },
    { name: 'LFTs (AST/ALT/ALP/Bili)', tube: 'Gold / SST' },
    { name: 'Troponin I', tube: 'Gold / SST' },
    { name: 'CRP', tube: 'Gold / SST' },
    { name: 'Urinalysis Dipstick', tube: 'Urine Cup' },
  ],
  HEMATOLOGY: [
    { name: 'CBC / FBC with Diff', tube: 'Purple (EDTA)' },
    { name: 'PT / INR / aPTT', tube: 'Light Blue (Citrate)' },
    { name: 'D-Dimer', tube: 'Light Blue (Citrate)' },
    { name: 'ESR', tube: 'Purple (EDTA)' },
    { name: 'Blood Group & Crossmatch', tube: 'Pink / EDTA' },
  ],
  PATHOLOGY: [
    { name: 'Biopsy (Histopathology)', tube: '10% Formalin Jar' },
    { name: 'Cytology / FNA', tube: 'Cytology Slide / Fixative' },
    { name: 'Body Fluid Cytology', tube: 'Sterile Container' },
  ],
  MICROBIOLOGY: [
    { name: 'Blood Culture x2 (Aerobic/Anaerobic)', tube: 'Culture Bottles' },
    { name: 'Urine Culture & Sensitivity', tube: 'Sterile Urine Cup' },
    { name: 'Gram Stain', tube: 'Sterile Swab / Container' },
    { name: 'AFB / GeneXpert MTB/RIF', tube: 'Sputum Cup' },
    { name: 'Malaria / HIV / Hep B/C RDT', tube: 'Purple (EDTA)' },
  ],
};

export default function LabOrderEntryModal({
  patient,
  onClose,
  orderedBy = 'Attending Clinician',
}: LabOrderEntryModalProps) {
  const [division, setDivision] = useState<LabDivision>('BIOCHEMISTRY');
  const [testName, setTestName] = useState(TESTS_BY_DIVISION.BIOCHEMISTRY[0].name);
  const [priority, setPriority] = useState<'STAT' | 'URGENT' | 'ROUTINE'>('STAT');
  const [indication, setIndication] = useState('');

  const selectedTest =
    TESTS_BY_DIVISION[division].find((t) => t.name === testName) ??
    TESTS_BY_DIVISION[division][0];

  function handleDivisionChange(next: LabDivision) {
    setDivision(next);
    setTestName(TESTS_BY_DIVISION[next][0].name);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const accNum = Math.floor(1000 + Math.random() * 9000);
    await db.labOrders.add({
      id: `lab-${Date.now()}`,
      accession: `ACC-2026-${accNum}`,
      patientId: patient.id,
      division,
      testName: selectedTest.name,
      tubeType: selectedTest.tube,
      priority,
      indication: indication.trim() || patient.chiefComplaint,
      status: 'ORDERED',
      orderedBy,
      orderedAt: new Date().toISOString(),
    });

    await db.auditLogs.add({
      id: `audit-${Date.now()}`,
      timestamp: new Date().toISOString(),
      staffName: orderedBy,
      actionType: 'LAB_ORDERED',
      patientMrn: patient.mrn,
      reason: `Ordered ${selectedTest.name} (${division} · ${priority})`,
    });

    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-surface border border-outline rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-outline flex items-center justify-between bg-surface-subtle">
          <div className="flex items-center gap-2">
            <FlaskConical className="w-4 h-4 text-primary" />
            <h2 className="font-heading font-bold text-sm">
              Order Lab Test — {patient.fullName}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-on-surface-muted hover:text-on-surface"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 text-sm">
          <div>
            <label className="block text-xs font-semibold mb-1.5">Lab Division</label>
            <div className="grid grid-cols-2 gap-2">
              {(['BIOCHEMISTRY', 'HEMATOLOGY', 'PATHOLOGY', 'MICROBIOLOGY'] as LabDivision[]).map(
                (div) => (
                  <button
                    key={div}
                    type="button"
                    onClick={() => handleDivisionChange(div)}
                    className={`h-9 rounded-lg border text-xs font-semibold ${
                      division === div
                        ? 'bg-primary text-white border-primary'
                        : 'bg-surface-canvas border-outline text-on-surface-subtle'
                    }`}
                  >
                    {div}
                  </button>
                )
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Test</label>
            <select
              value={testName}
              onChange={(e) => setTestName(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-outline bg-surface-canvas"
            >
              {TESTS_BY_DIVISION[division].map((t) => (
                <option key={t.name} value={t.name}>
                  {t.name} — {t.tube}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as 'STAT' | 'URGENT' | 'ROUTINE')}
                className="w-full h-10 px-3 rounded-lg border border-outline bg-surface-canvas"
              >
                <option value="STAT">STAT</option>
                <option value="URGENT">URGENT</option>
                <option value="ROUTINE">ROUTINE</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Tube / Specimen</label>
              <input
                type="text"
                readOnly
                value={selectedTest.tube}
                className="w-full h-10 px-3 rounded-lg border border-outline bg-surface-subtle text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Clinical Indication</label>
            <input
              type="text"
              placeholder="e.g., Suspected sepsis / rule out anemia"
              value={indication}
              onChange={(e) => setIndication(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-outline bg-surface-canvas"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-4 rounded-lg border border-outline text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="h-9 px-4 rounded-lg bg-primary text-white text-xs font-semibold"
            >
              Submit Lab Order
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}