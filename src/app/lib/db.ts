import Dexie, { type Table } from 'dexie';
import type {
  Patient,
  VitalObservation,
  LabOrder,
  SyncQueueItem,
  AuditLogEntry,
} from './types';

export class AfyaCoreDB extends Dexie {
  patients!: Table<Patient, string>;
  vitals!: Table<VitalObservation, string>;
  labOrders!: Table<LabOrder, string>;
  syncQueue!: Table<SyncQueueItem, string>;
  auditLogs!: Table<AuditLogEntry, string>;

  constructor() {
    super('AfyaCoreEMR');
    this.version(1).stores({
      patients: 'id, mrn, wardBed, latestNews2, syncStatus',
      vitals: 'id, patientId, recordedAt, news2Score, syncStatus',
      labOrders: 'id, accessionId, patientId, division, priority, status, syncStatus',
      syncQueue: 'id, entityType, entityId, queuedAt',
      auditLogs: 'id, timestamp, actionType, patientMrn',
    });
  }
}

export const db = new AfyaCoreDB();