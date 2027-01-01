'use client';

import DatabaseBackupCard from '../components/DatabaseBackupCard'; <DatabaseBackupCard />
import { useEffect } from 'react';
import Link from 'next/link';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ClipboardList,
  Activity,
  FlaskConical,
  BarChart3,
  Lock,
  LogOut,
  CheckCircle2,
  ShieldCheck,
  Users,
  Clock,
} from 'lucide-react';
import { db } from '../lib/db';
import { ensureSeeded } from '../lib/seed';
import type { Patient, LabOrder, AuditLogEntry } from '../lib/types';

export default function HospitalAdminPage() {
  useEffect(() => {
    ensureSeeded().catch(console.error);
  }, []);

  const patients = useLiveQuery(() => db.patients.toArray(), [], [] as Patient[]);
  const labOrders = useLiveQuery(() => db.labOrders.toArray(), [], [] as LabOrder[]);
  const auditLogs = useLiveQuery(
    () => db.auditLogs.orderBy('timestamp').reverse().toArray(),
    [],
    [] as AuditLogEntry[]
  );

  const criticalPatients = patients.filter((p) => p.latestNews2 >= 7).length;
  const releasedLabs = labOrders.filter((o) => o.status === 'RELEASED').length;
  const pendingLabs = labOrders.filter(
    (o) => o.status === 'ORDERED' || o.status === 'IN_PROGRESS'
  ).length;

  return (
    
    <div className="min-h-screen flex bg-surface-canvas text-on-surface">
      {/* Left Sidebar */}
      <aside className="w-[240px] shrink-0 bg-surface border-r border-outline flex flex-col justify-between min-h-screen">
        <div>
          <div className="h-[60px] px-4 border-b border-outline flex items-center gap-2.5">
            <div className="w-7 h-7 rounded bg-primary flex items-center justify-center text-white font-bold">
              +
            </div>
            <span className="font-heading font-bold text-base">AfyaCore</span>
          </div>

          <nav className="py-3 flex flex-col gap-1 px-3">
            <Link
              href="/doctor"
              className="h-10 px-3 rounded-lg text-on-surface-subtle hover:bg-surface-subtle text-sm flex items-center gap-2.5"
            >
              <ClipboardList className="w-4 h-4" />
              Ward Board
            </Link>
            <Link
              href="/nurse"
              className="h-10 px-3 rounded-lg text-on-surface-subtle hover:bg-surface-subtle text-sm flex items-center gap-2.5"
            >
              <Activity className="w-4 h-4" />
              Nurse Triage
            </Link>
            <Link
              href="/lab"
              className="h-10 px-3 rounded-lg text-on-surface-subtle hover:bg-surface-subtle text-sm flex items-center gap-2.5"
            >
              <FlaskConical className="w-4 h-4" />
              Lab Queue
            </Link>
            <Link
              href="/admin"
              className="h-10 px-3 rounded-lg bg-primary-tint text-primary font-semibold text-sm flex items-center gap-2.5"
            >
              <BarChart3 className="w-4 h-4" />
              Hospital Admin
            </Link>
          </nav>
        </div>

        <div className="border-t border-outline p-3 space-y-2">
          <Link
            href="/"
            className="h-9 px-3 rounded-lg text-on-surface-subtle hover:bg-surface-subtle text-sm flex items-center gap-2.5"
          >
            <Lock className="w-4 h-4" />
            Lock Screen (PIN)
          </Link>
          <div className="p-2.5 rounded-lg bg-surface-canvas border border-outline flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center text-xs font-bold">
                HA
              </div>
              <div>
                <p className="text-xs font-semibold">Admin Desk</p>
                <p className="text-[11px] font-semibold text-primary">Hospital Admin</p>
              </div>
            </div>
            <Link href="/" className="text-on-surface-muted hover:text-on-surface">
              <LogOut className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-[60px] bg-surface border-b border-outline px-6 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm">
            <span className="text-on-surface-muted">Operations</span>
            <span className="text-on-surface-muted">/</span>
            <span className="font-semibold">Hospital Admin Overview</span>
          </div>
          <div className="h-8 px-3 rounded-full bg-success-tint border border-success text-on-success-tint flex items-center gap-2 text-xs font-semibold">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Offline Cache Ready</span>
          </div>
        </header>

        <main className="p-6 max-w-[1440px] w-full mx-auto space-y-6">
          <div>
            <h1 className="font-heading text-2xl font-bold">Kibagabaga Operations</h1>
            <p className="text-sm text-on-surface-subtle">
              Live occupancy, 4-division lab turnaround, and clinical audit log.
            </p>
          </div>

          {/* KPI Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-surface border border-outline rounded-xl p-4 space-y-1">
              <span className="text-xs font-semibold text-on-surface-muted flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-primary" />
                Active Inpatients
              </span>
              <p className="font-mono text-2xl font-bold tabular-nums">{patients.length}</p>
            </div>
            <div className="bg-surface border border-outline rounded-xl p-4 space-y-1">
              <span className="text-xs font-semibold text-on-surface-muted">
                Critical NEWS2 ≥ 7
              </span>
              <p className="font-mono text-2xl font-bold text-critical tabular-nums">
                {criticalPatients}
              </p>
            </div>
            <div className="bg-surface border border-outline rounded-xl p-4 space-y-1">
              <span className="text-xs font-semibold text-on-surface-muted flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-warning" />
                Pending Lab Orders
              </span>
              <p className="font-mono text-2xl font-bold tabular-nums">{pendingLabs}</p>
            </div>
            <div className="bg-surface border border-outline rounded-xl p-4 space-y-1">
              <span className="text-xs font-semibold text-on-surface-muted">
                Released Lab Results
              </span>
              <p className="font-mono text-2xl font-bold text-success tabular-nums">
                {releasedLabs}
              </p>
            </div>
          </div>

          {/* Clinical Audit Log */}
          <section className="bg-surface border border-outline rounded-xl overflow-hidden">
            <div className="px-4 py-3 bg-surface-subtle border-b border-outline flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-primary" />
              <h2 className="text-xs font-bold">Clinical Audit Log ({auditLogs.length})</h2>
            </div>
            <div className="divide-y divide-outline">
              {auditLogs.map((entry) => (
                <div
                  key={entry.id}
                  className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <span className="font-bold text-on-surface">{entry.staffName}</span>{' '}
                    <span className="text-on-surface-muted">({entry.actionType})</span>
                    <p className="text-on-surface-subtle mt-0.5">{entry.reason}</p>
                  </div>
                  <div className="text-right font-mono text-on-surface-muted tabular-nums">
                    {entry.patientMrn && <div>{entry.patientMrn}</div>}
                    <div>{new Date(entry.timestamp).toLocaleString()}</div>
                  </div>
                </div>
                
              ))}
              {auditLogs.length === 0 && (
                <p className="p-6 text-xs text-on-surface-muted text-center">
                  No audit events logged yet.
                </p>
              )}
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}