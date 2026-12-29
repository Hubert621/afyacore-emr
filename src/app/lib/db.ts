import Dexie, { type Table } from 'dexie';
import type {
  Patient,
  VitalObservation,
  LabOrder,
  AuditLogEntry,
  SyncQueueItem,
  StaffMember,
} from './types';

class AfyaCoreDB extends Dexie {
  patients!: Table<Patient, string>;
  vitals!: Table<VitalObservation, string>;
  labOrders!: Table<LabOrder, string>;
  auditLogs!: Table<AuditLogEntry, string>;
  syncQueue!: Table<SyncQueueItem, string>;
  staff!: Table<StaffMember, string>;

  constructor() {
    super('AfyaCoreEMR');
    this.version(1).stores({
      patients: 'id, mrn, ward, latestNews2',
      vitals: 'id, patientId, recordedAt',
      labOrders: 'id, patientId, division, status, orderedAt',
      auditLogs: 'id, timestamp, actionType',
      syncQueue: 'id, synced, createdAt',
    });
    this.version(2).stores({
      patients: 'id, mrn, department, status, latestNews2',
      vitals: 'id, patientId, recordedAt',
      labOrders: 'id, patientId, division, status, orderedAt',
      auditLogs: 'id, timestamp, actionType',
      syncQueue: 'id, synced, createdAt',
      staff: 'id, email, role, department',
    });
  }
}

export const db = new AfyaCoreDB();