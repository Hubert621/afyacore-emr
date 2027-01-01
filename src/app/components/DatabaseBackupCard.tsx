'use client';

import { useRef, useState } from 'react';
import { Download, Upload, Database, CheckCircle2, AlertTriangle } from 'lucide-react';
import { db } from '../lib/db';

const BACKUP_VERSION = 1;

interface AfyaCoreBackup {
  app: 'AfyaCore EMR';
  schemaVersion: number;
  backupVersion: number;
  exportedAt: string;
  tables: {
    patients: unknown[];
    vitals: unknown[];
    labOrders: unknown[];
    auditLogs: unknown[];
    syncQueue: unknown[];
    staff: unknown[];
    hospitals: unknown[];
    clinicalNotes: unknown[];
    comments: unknown[];
  };
}

export default function DatabaseBackupCard() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [replaceExisting, setReplaceExisting] = useState(false);
  const [status, setStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  async function handleExport() {
    setBusy(true);
    setStatus(null);
    try {
      const payload: AfyaCoreBackup = {
        app: 'AfyaCore EMR',
        schemaVersion: 4,
        backupVersion: BACKUP_VERSION,
        exportedAt: new Date().toISOString(),
        tables: {
          patients: await db.patients.toArray(),
          vitals: await db.vitals.toArray(),
          labOrders: await db.labOrders.toArray(),
          auditLogs: await db.auditLogs.toArray(),
          syncQueue: await db.syncQueue.toArray(),
          staff: await db.staff.toArray(),
          hospitals: await db.hospitals.toArray(),
          clinicalNotes: await db.clinicalNotes.toArray(),
          comments: await db.comments.toArray(),
        },
      };

      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const stamp = new Date().toISOString().slice(0, 10);
      const a = document.createElement('a');
      a.href = url;
      a.download = `afyacore-emr-backup-${stamp}.json`;
      a.click();
      URL.revokeObjectURL(url);

      const total = Object.values(payload.tables).reduce((sum, arr) => sum + arr.length, 0);
      setStatus({
        type: 'ok',
        text: `Exported ${total} records to afyacore-emr-backup-${stamp}.json`,
      });
    } catch (err) {
      setStatus({
        type: 'err',
        text: `Export failed: ${err instanceof Error ? err.message : 'Unknown error'}`,
      });
    } finally {
      setBusy(false);
    }
  }

  async function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setBusy(true);
    setStatus(null);
    try {
      const raw = await file.text();
      const parsed = JSON.parse(raw) as Partial<AfyaCoreBackup>;

      if (parsed.app !== 'AfyaCore EMR' || !parsed.tables) {
        throw new Error('Invalid file. Please select an AfyaCore EMR JSON backup.');
      }

      const t = parsed.tables;
      await db.transaction(
        'rw',
        [
          db.patients,
          db.vitals,
          db.labOrders,
          db.auditLogs,
          db.syncQueue,
          db.staff,
          db.hospitals,
          db.clinicalNotes,
          db.comments,
        ],
        async () => {
          if (replaceExisting) {
            await Promise.all([
              db.patients.clear(),
              db.vitals.clear(),
              db.labOrders.clear(),
              db.auditLogs.clear(),
              db.syncQueue.clear(),
              db.staff.clear(),
              db.hospitals.clear(),
              db.clinicalNotes.clear(),
              db.comments.clear(),
            ]);
          }

          if (Array.isArray(t.patients) && t.patients.length) await db.patients.bulkPut(t.patients as never[]);
          if (Array.isArray(t.vitals) && t.vitals.length) await db.vitals.bulkPut(t.vitals as never[]);
          if (Array.isArray(t.labOrders) && t.labOrders.length) await db.labOrders.bulkPut(t.labOrders as never[]);
          if (Array.isArray(t.auditLogs) && t.auditLogs.length) await db.auditLogs.bulkPut(t.auditLogs as never[]);
          if (Array.isArray(t.syncQueue) && t.syncQueue.length) await db.syncQueue.bulkPut(t.syncQueue as never[]);
          if (Array.isArray(t.staff) && t.staff.length) await db.staff.bulkPut(t.staff as never[]);
          if (Array.isArray(t.hospitals) && t.hospitals.length) await db.hospitals.bulkPut(t.hospitals as never[]);
          if (Array.isArray(t.clinicalNotes) && t.clinicalNotes.length) {
            await db.clinicalNotes.bulkPut(t.clinicalNotes as never[]);
          }
          if (Array.isArray(t.comments) && t.comments.length) await db.comments.bulkPut(t.comments as never[]);
        }
      );

      const importedCount = Object.values(t).reduce(
        (sum, arr) => sum + (Array.isArray(arr) ? arr.length : 0),
        0
      );
      setStatus({
        type: 'ok',
        text: `${replaceExisting ? 'Restored' : 'Merged'} ${importedCount} records from ${file.name}.`,
      });
    } catch (err) {
      setStatus({
        type: 'err',
        text: `Import failed: ${err instanceof Error ? err.message : 'Invalid JSON'}`,
      });
    } finally {
      setBusy(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  return (
    <section className="bg-surface border border-outline rounded-xl p-5 space-y-4">
      <div className="flex items-start gap-3">
        <div className="w-9 h-9 rounded-lg bg-primary-tint text-primary flex items-center justify-center shrink-0">
          <Database className="w-4 h-4" />
        </div>
        <div>
          <h2 className="font-heading text-sm font-bold">Database Backup &amp; Restore (JSON)</h2>
          <p className="text-xs text-on-surface-subtle">
            Export all local accounts, patients, vitals, lab orders, clinical notes, and comments to move them between devices or Vercel URLs.
          </p>
        </div>
      </div>

      {status && (
        <div
          className={`p-3 rounded-lg border text-xs font-semibold flex items-center gap-2 ${
            status.type === 'ok'
              ? 'bg-success-tint border-success text-on-success-tint'
              : 'bg-critical-tint border-critical text-critical'
          }`}
        >
          {status.type === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 shrink-0" />
          )}
          <span>{status.text}</span>
        </div>
      )}

      <label className="flex items-center gap-2 text-xs text-on-surface-subtle cursor-pointer">
        <input
          type="checkbox"
          checked={replaceExisting}
          onChange={(e) => setReplaceExisting(e.target.checked)}
        />
        Replace existing local data on import (unchecked = safely merge without deleting)
      </label>

      <div className="flex flex-wrap gap-2.5">
        <button
          type="button"
          disabled={busy}
          onClick={handleExport}
          className="h-10 px-4 rounded-lg bg-primary text-white text-xs font-semibold inline-flex items-center gap-2 hover:opacity-95 disabled:opacity-50"
        >
          <Download className="w-4 h-4" />
          Export Backup (.json)
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept="application/json,.json"
          onChange={handleImport}
          className="hidden"
        />
        <button
          type="button"
          disabled={busy}
          onClick={() => fileInputRef.current?.click()}
          className="h-10 px-4 rounded-lg border border-outline bg-surface text-xs font-semibold inline-flex items-center gap-2 hover:bg-surface-subtle disabled:opacity-50"
        >
          <Upload className="w-4 h-4 text-primary" />
          Import Backup (.json)
        </button>
      </div>
    </section>
  );
}