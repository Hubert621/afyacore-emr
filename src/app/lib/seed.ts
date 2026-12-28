import { db } from './db';
import type { Patient, VitalObservation, LabOrder, AuditLogEntry } from './types';

export const SEED_PATIENTS: Patient[] = [
  {
    id: 'pat-0841',
    mrn: 'MRN-2026-0841',
    fullName: 'Jean Claude Uwimana',
    age: 25,
    sex: 'M',
    wardBed: 'ER-02',
    attendingDoctor: 'Dr. H. Nziza',
    workingDiagnosis: 'Sepsis · Community-Acquired Pneumonia',
    allergies: [
      { substance: 'Penicillin', reaction: 'Anaphylaxis', severity: 'SEVERE' },
    ],
    latestNews2: 11,
    updatedAt: '2026-12-28T19:45:00Z',
    syncStatus: 'PENDING',
  },
  {
    id: 'pat-0839',
    mrn: 'MRN-2026-0839',
    fullName: 'Beatrice Mukamana',
    age: 41,
    sex: 'F',
    wardBed: 'ER-04',
    attendingDoctor: 'Dr. H. Nziza',
    workingDiagnosis: 'Diabetic Ketoacidosis (DKA)',
    allergies: [
      { substance: 'Sulfonamides', reaction: 'Rash', severity: 'MILD' },
    ],
    latestNews2: 8,
    updatedAt: '2026-12-28T19:37:00Z',
    syncStatus: 'SYNCED',
  },
  {
    id: 'pat-0812',
    mrn: 'MRN-2026-0812',
    fullName: 'Emmanuel Habimana',
    age: 62,
    sex: 'M',
    wardBed: 'IM-02',
    attendingDoctor: 'Dr. A. Mugisha',
    workingDiagnosis: 'Severe Malaria · Acute Kidney Injury',
    allergies: [],
    latestNews2: 6,
    updatedAt: '2026-12-28T19:21:00Z',
    syncStatus: 'SYNCED',
  },
  {
    id: 'pat-0825',
    mrn: 'MRN-2026-0825',
    fullName: 'Patrick Kamanzi',
    age: 54,
    sex: 'M',
    wardBed: 'IM-07',
    attendingDoctor: 'Dr. H. Nziza',
    workingDiagnosis: 'Acute COPD Exacerbation',
    allergies: [
      { substance: 'NSAIDs / Ibuprofen', reaction: 'Bronchospasm', severity: 'SEVERE' },
    ],
    latestNews2: 5,
    updatedAt: '2026-12-28T19:14:00Z',
    syncStatus: 'SYNCED',
  },
];

export const SEED_VITALS: VitalObservation[] = [
  {
    id: 'vit-001',
    patientId: 'pat-0841',
    recordedAt: '2026-12-28T19:45:00Z',
    recordedBy: 'Nurse A. Mukamana',
    tempC: 38.6,
    systolicBp: 86,
    diastolicBp: 52,
    heartRate: 124,
    respRate: 26,
    spo2: 94,
    supplementalO2: false,
    avpu: 'V',
    bloodGlucoseMmol: 18.4,
    painScore: 6,
    news2Score: 11,
    syncStatus: 'SYNCED',
  },
];

export const SEED_LAB_ORDERS: LabOrder[] = [
  {
    id: 'lab-001',
    accessionId: 'ACC-2026-0412',
    patientId: 'pat-0841',
    division: 'BIOCHEMISTRY',
    testName: 'Serum Lactate',
    specimenTube: 'Grey (NaF/Oxalate)',
    priority: 'STAT',
    clinicalIndication: 'Suspected Sepsis-3 triage',
    status: 'RELEASED',
    orderedBy: 'Dr. H. Nziza',
    orderedAt: '2026-12-28T19:00:00Z',
    syncStatus: 'SYNCED',
  },
  {
    id: 'lab-002',
    accessionId: 'ACC-2026-0412',
    patientId: 'pat-0841',
    division: 'HEMATOLOGY',
    testName: 'CBC / FBC with Diff',
    specimenTube: 'Purple (EDTA)',
    priority: 'STAT',
    clinicalIndication: 'Leukocytosis workup',
    status: 'RELEASED',
    orderedBy: 'Dr. H. Nziza',
    orderedAt: '2026-12-28T19:00:00Z',
    syncStatus: 'SYNCED',
  },
  {
    id: 'lab-003',
    accessionId: 'ACC-2026-0413',
    patientId: 'pat-0841',
    division: 'MICROBIOLOGY',
    testName: 'Blood Culture x2 (Aerobic/Anaerobic)',
    specimenTube: 'Culture Bottles',
    priority: 'STAT',
    clinicalIndication: 'Sepsis before antibiotics',
    status: 'IN_PROGRESS',
    orderedBy: 'Dr. H. Nziza',
    orderedAt: '2026-12-28T19:05:00Z',
    syncStatus: 'SYNCED',
  },
];

export const SEED_AUDIT_LOGS: AuditLogEntry[] = [
  {
    id: 'aud-001',
    timestamp: '2026-12-28T19:48:00Z',
    staffName: 'J. Mukamana (Lab Tech)',
    role: 'LAB_TECH',
    actionType: 'CRITICAL_CALLBACK',
    patientMrn: 'MRN-2026-0841',
    reason: 'Called Dr. H. Nziza — Serum Lactate 4.8 mmol/L (Panic)',
  },
];

export async function ensureSeeded() {
  const count = await db.patients.count();
  if (count === 0) {
    await db.patients.bulkAdd(SEED_PATIENTS);
    await db.vitals.bulkAdd(SEED_VITALS);
    await db.labOrders.bulkAdd(SEED_LAB_ORDERS);
    await db.auditLogs.bulkAdd(SEED_AUDIT_LOGS);
  }
}