export type Role =
  | 'DOCTOR'
  | 'NURSE'
  | 'LAB_TECH'
  | 'RECEPTIONIST'
  | 'HOSPITAL_ADMIN'
  | 'TECH_ADMIN';

export type Department =
  | 'Internal Medicine'
  | 'Pediatrics'
  | 'Surgery'
  | 'Neurology'
  | 'Oncology'
  | 'Dermatology'
  | 'Emergency / Triage'
  | 'OB/GYN';

export const DEPARTMENTS: Department[] = [
  'Internal Medicine',
  'Pediatrics',
  'Surgery',
  'Neurology',
  'Oncology',
  'Dermatology',
  'Emergency / Triage',
  'OB/GYN',
];

export type PatientStatus = 'WAITING' | 'ADMITTED' | 'DISCHARGED';

export interface AllergyItem {
  substance: string;
  reaction?: string;
  severity: 'HIGH' | 'MODERATE' | 'LOW';
}

export interface StaffMember {
  id: string;
  fullName: string;
  email: string;
  role: Role;
  department?: Department;
  pin: string;
  password: string;
  createdAt: string;
}

export interface Patient {
  id: string;
  mrn: string;
  fullName: string;
  age: number;
  sex: 'M' | 'F';
  phone?: string;
  bed: string;
  ward: string;
  wardBed?: string;
  department: Department;
  status: PatientStatus;
  assignedDoctorName?: string;
  attendingDoctor?: string;
  workingDiagnosis?: string;
  chiefComplaint: string;
  allergies: AllergyItem[];
  latestNews2: number;
  registeredAt: string;
}

export interface VitalObservation {
  id: string;
  patientId: string;
  recordedAt: string;
  recordedBy: string;
  rr: number;
  spo2: number;
  onOxygen: boolean;
  sbp: number;
  hr: number;
  avpu: 'A' | 'C' | 'V' | 'P' | 'U';
  temp: number;
  news2: number;
}

export type VitalRecord = VitalObservation;

export type LabDivision = 'BIOCHEMISTRY' | 'HEMATOLOGY' | 'PATHOLOGY' | 'MICROBIOLOGY';
export type LabStatus = 'ORDERED' | 'IN_PROGRESS' | 'RELEASED' | 'REJECTED';

export interface LabOrder {
  id: string;
  accession: string;
  patientId: string;
  division: LabDivision;
  testName: string;
  tubeType: string;
  priority: 'STAT' | 'URGENT' | 'ROUTINE';
  indication: string;
  status: LabStatus;
  orderedBy: string;
  orderedAt: string;
  resultValue?: string;
  verifiedBy?: string;
  verifiedAt?: string;
  rejectReason?: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  staffName: string;
  actionType: string;
  patientMrn?: string;
  reason: string;
}

export interface SyncQueueItem {
  id: string;
  entity: string;
  action: string;
  createdAt: string;
  synced: boolean;
}
export interface Hospital {
  id: string;
  name: string;
  createdAt: string;
}

export interface StaffMember {
  id: string;
  fullName: string;
  email: string;
  role: Role;
  department?: Department;
  hospital: string;
  pin: string;
  password: string;
  createdAt: string;
}
export interface ClinicalNote {
  id: string;
  patientId: string;
  history: string;
  medicalHistory: string;
  familyHistory: string;
  diagnosis: string;
  finalDiagnosis: string;
  managementPlan: string;
  medications: string;
  updatedBy: string;
  updatedAt: string;
}

export interface CommentEntry {
  id: string;
  patientId: string;
  role: Role;
  authorName: string;
  text: string;
  createdAt: string;
}
export interface ClinicalNote {
  id: string;
  patientId: string;
  history: string;
  medicalHistory: string;
  familyHistory: string;
  diagnosis: string;
  finalDiagnosis: string;
  managementPlan: string;
  medications: string;
  updatedBy: string;
  updatedAt: string;
}

export interface CommentEntry {
  id: string;
  patientId: string;
  role: Role;
  authorName: string;
  text: string;
  createdAt: string;
}