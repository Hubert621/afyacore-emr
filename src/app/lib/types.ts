export type UserRole =
  | 'DOCTOR'
  | 'NURSE'
  | 'LAB_TECH'
  | 'HOSPITAL_ADMIN'
  | 'TECH_ADMIN';

// Strictly 4 Beilton Simulation Lab divisions (no imaging)
export type LabDivision =
  | 'BIOCHEMISTRY'
  | 'HEMATOLOGY'
  | 'PATHOLOGY'
  | 'MICROBIOLOGY';

export type OrderPriority = 'ROUTINE' | 'URGENT' | 'STAT';
export type SyncStatus = 'SYNCED' | 'PENDING' | 'CONFLICT';
export type AvpuScore = 'A' | 'C' | 'V' | 'P' | 'U';

export interface Patient {
  id: string; // UUID
  mrn: string; // e.g., MRN-2026-0841
  fullName: string;
  age: number;
  sex: 'M' | 'F';
  wardBed: string; // e.g., ER-02
  attendingDoctor: string;
  workingDiagnosis: string;
  allergies: { substance: string; reaction: string; severity: 'MILD' | 'SEVERE' }[];
  latestNews2: number;
  updatedAt: string;
  syncStatus: SyncStatus;
}

export interface VitalObservation {
  id: string;
  patientId: string;
  recordedAt: string;
  recordedBy: string;
  tempC: number;
  systolicBp: number;
  diastolicBp: number;
  heartRate: number;
  respRate: number;
  spo2: number;
  supplementalO2: boolean;
  o2FlowLpm?: number;
  avpu: AvpuScore;
  bloodGlucoseMmol?: number;
  painScore?: number;
  news2Score: number;
  syncStatus: SyncStatus;
}

export interface LabOrder {
  id: string;
  accessionId: string; // e.g., ACC-2026-0412
  patientId: string;
  division: LabDivision;
  testName: string;
  specimenTube: string; // e.g., Gold (SST), Purple (EDTA)
  anatomicalSite?: string; // Required for Pathology biopsies
  priority: OrderPriority;
  clinicalIndication: string;
  status: 'ORDERED' | 'IN_PROGRESS' | 'PENDING_VERIFY' | 'RELEASED' | 'REJECTED';
  rejectionReason?: 'Hemolyzed' | 'Clotted' | 'QNS' | 'Unlabeled';
  orderedBy: string;
  orderedAt: string;
  syncStatus: SyncStatus;
}

export interface SyncQueueItem {
  id: string;
  entityType: 'patient' | 'vital' | 'lab_order' | 'audit_log';
  entityId: string;
  operation: 'CREATE' | 'UPDATE';
  payload: unknown;
  terminalId: string;
  queuedAt: string;
  retries: number;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  staffName: string;
  role: UserRole;
  actionType: 'CDS_OVERRIDE' | 'SAMPLE_REJECTED' | 'ROLE_CHANGED' | 'CRITICAL_CALLBACK';
  patientMrn?: string;
  reason: string;
}