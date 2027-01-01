'use client';

import { useState } from 'react';
import { X, FlaskConical } from 'lucide-react';
import { db } from '../lib/db';
import type { LabDivision, Patient } from '../lib/types';

const LAB_CATALOG: Record<LabDivision, { tube: string; tests: string[] }> = {
  HEMATOLOGY: {
    tube: 'EDTA (Purple Top)',
    tests: [
      'CBC / FBC (Complete Blood Count Panel)',
      'White Blood Cells (WBC / Leukocytes)',
      'Erythrocytes (RBC Count)',
      'Hemoglobin (Hb)',
      'Hematocrit (Hct / PCV)',
      'Platelets (PLT)',
      'Differential Count (Neutrophils / Lymphocytes / Monocytes / Eosinophils / Basophils)',
      'MCV / MCH / MCHC (Red Cell Indices)',
      'ESR (Erythrocyte Sedimentation Rate)',
      'Peripheral Blood Smear',
      'PT / INR',
      'aPTT',
      'D-Dimer',
      'Blood Group & Crossmatch',
      'Reticulocyte Count',
    ],
  },
  BIOCHEMISTRY: {
    tube: 'SST / Heparin (Gold / Green Top)',
    tests: [
      'BMP Panel (Na / K / Cl / HCO3 / BUN / Cr)',
      'Serum Sodium (Na+)',
      'Serum Potassium (K+)',
      'Serum Chloride (Cl-)',
      'Bicarbonate (HCO3-)',
      'Blood Urea Nitrogen (BUN) / Urea',
      'Serum Creatinine (Cr)',
      'eGFR',
      'LFT Panel (ALT / AST / ALP / Bilirubin)',
      'ALT (SGPT)',
      'AST (SGOT)',
      'ALP (Alkaline Phosphatase)',
      'GGT',
      'Total & Direct Bilirubin',
      'Serum Albumin & Total Protein',
      'Fasting / Random Blood Glucose',
      'HbA1c',
      'Quantitative Serum β-hCG',
      'CRP (C-Reactive Protein)',
      'Serum Lactate',
      'Troponin I / T',
      'Lipid Profile (TC / LDL / HDL / TG)',
      'Serum Ketones',
      'ABG / VBG',
      'Urinalysis Dipstick',
    ],
  },
  MICROBIOLOGY: {
    tube: 'Sterile Container / Swab / Culture Bottle',
    tests: [
      'Blood Culture & Sensitivity',
      'Urine Culture & Sensitivity',
      'Sputum Culture & Sensitivity',
      'Wound / Pus Swab Culture & Sensitivity',
      'Stool Culture & Sensitivity',
      'Gram Stain',
      'AFB / Ziehl-Neelsen Stain',
      'India Ink Stain',
      'Malaria RDT (Pf / Pan)',
      'Malaria Blood Film (Microscopy)',
      'HIV RDT',
      'Hepatitis B Surface Antigen (HBsAg)',
      'Hepatitis C Antibody (Anti-HCV)',
      'GeneXpert MTB/RIF',
      'Syphilis RDT (VDRL / RPR)',
    ],
  },
  PATHOLOGY: {
    tube: '10% Formalin / Cytology Fixative',
    tests: [
      'Tissue Biopsy (Histopathology)',
      'Fine Needle Aspiration (FNA) Cytology',
      'Body Fluid Cytology (Pleural / Ascitic / CSF)',
      'Pap Smear (Cervical Cytology)',
      'Frozen Section',
      'Immunohistochemistry (IHC)',
    ],
  },
};

export default function LabOrderEntryModal({
  patient,
  orderedBy,
  onClose,
}: {
  patient: Patient;
  orderedBy: string;
  onClose: () => void;
}) {
  const [priority, setPriority] = useState<'ROUTINE' | 'URGENT' | 'STAT'>('ROUTINE');
  const [division, setDivision] = useState<LabDivision>('HEMATOLOGY');
  const [testName, setTestName] = useState(LAB_CATALOG.HEMATOLOGY.tests[0]);
  const [indication, setIndication] = useState('');
  const [saving, setSaving] = useState(false);

  function handleDivisionChange(next: LabDivision) {
    setDivision(next);
    setTestName(LAB_CATALOG[next].tests[0]);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const accession = `ACC-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
     await db.labOrders.add({
        id: `lab-${Date.now()}`,
        accession,
        patientId: patient.id,
        division,
        testName,
        tubeType: LAB_CATALOG[division].tube,
        priority,
        indication: indication.trim() || patient.chiefComplaint || 'Routine evaluation',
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
        reason: `Ordered ${testName} (${division})`,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
      <div className="bg-surface border border-outline rounded-xl w-full max-w-lg p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-outline pb-3">
          <div className="flex items-center gap-2">
            <FlaskConical className="w-4 h-4 text-primary" />
            <h2 className="font-heading text-sm font-bold">
              Order Lab Test — {patient.fullName}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded hover:bg-surface-subtle text-on-surface-muted"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold mb-1">Lab Division</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {(Object.keys(LAB_CATALOG) as LabDivision[]).map((div) => (
                <button
                  key={div}
                  type="button"
                  onClick={() => handleDivisionChange(div)}
                  className={`h-8 rounded-lg font-semibold border text-[11px] ${
                    division === div
                      ? 'bg-primary text-white border-primary'
                      : 'bg-surface border-outline text-on-surface-subtle hover:bg-surface-subtle'
                  }`}
                >
                  {div}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block font-semibold mb-1">
              Specific Test / Parameter
            </label>
            <select
              value={testName}
              onChange={(e) => setTestName(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-outline bg-surface-canvas"
            >
              {LAB_CATALOG[division].tests.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
            <p className="text-[11px] text-on-surface-muted mt-1">
              Specimen / Tube: <strong>{LAB_CATALOG[division].tube}</strong>
            </p>
          </div>

          <div>
            <label className="block font-semibold mb-1">Clinical Indication</label>
            <input
              type="text"
              value={indication}
              onChange={(e) => setIndication(e.target.value)}
              placeholder="e.g., Rule out anemia / monitor β-hCG"
              className="w-full h-10 px-3 rounded-lg border border-outline bg-surface-canvas"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-4 rounded-lg border border-outline bg-surface font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="h-9 px-4 rounded-lg bg-primary text-white font-semibold disabled:opacity-50"
            >
              {saving ? 'Ordering...' : 'Submit Lab Order'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}