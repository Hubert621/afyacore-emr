'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ClipboardList,
  Activity,
  FlaskConical,
  BarChart3,
  Cpu,
  Lock,
  LogOut,
  CheckCircle2,
  Database,
  RefreshCw,
} from 'lucide-react';
import { db } from '../lib/db';
import { ensureSeeded } from '../lib/seed';

export default function TechAdminPage() {
  const [resetMsg, setResetMsg] = useState('');

  useEffect(() => {
    ensureSeeded().catch(console.error);
  }, []);

  const patientCount = useLiveQuery(() => db.patients.count(), [], 0);
  const vitalsCount = useLiveQuery(() => db.vitals.count(), [], 0);
  const labCount = useLiveQuery(() => db.labOrders.count(), [], 0);
  const auditCount = useLiveQuery(() => db.auditLogs.count(), [], 0);
  const syncQueueCount = useLiveQuery(() => db.syncQueue.count(), [], 0);

  async function handleResetDemo() {
    await db.patients.clear();
    await db.vitals.clear();
    await db.labOrders.clear();
    await db.auditLogs.clear();
    await db.syncQueue.clear();
    await ensureSeeded();
    setResetMsg('IndexedDB cleared and re-seeded with fresh demo data.');
    setTimeout(() => setResetMsg(''), 3000);
  }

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
              className="h-10 px-3 rounded-lg text-on-surface-subtle hover:bg-surface-subtle text-sm flex items-center gap-2.5"
            >
              <BarChart3 className="w-4 h-4" />
              Hospital Admin
            </Link>
            <Link
              href="/tech-admin"
              className="h-10 px-3 rounded-lg bg-primary-tint text-primary font-semibold text-sm flex items-center gap-2.5"
            >
              <Cpu className="w-4 h-4" />
              Tech Admin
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
                TA
              </div>
              <div>
                <p className="text-xs font-semibold">IT Operations</p>
                <p className="text-[11px] font-semibold text-primary">Tech Admin</p>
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
            <span className="text-on-surface-muted">System</span>
            <span className="text-on-surface-muted">/</span>
            <span className="font-semibold">Terminal Health & Offline Sync</span>
          </div>
          <div className="h-8 px-3 rounded-full bg-success-tint border border-success text-on-success-tint flex items-center gap-2 text-xs font-semibold">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>IndexedDB Healthy</span>
          </div>
        </header>

        <main className="p-6 max-w-[1440px] w-full mx-auto space-y-6">
          {resetMsg && (
            <div className="p-3 rounded-lg bg-success-tint border border-success text-on-success-tint text-sm font-semibold">
              {resetMsg}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="font-heading text-2xl font-bold">Offline Sync & Storage</h1>
              <p className="text-sm text-on-surface-subtle">
                Live record counts inside this browser's local Dexie.js database.
              </p>
            </div>
            <button
              type="button"
              onClick={handleResetDemo}
              className="h-9 px-4 rounded-lg border border-outline bg-surface text-xs font-semibold inline-flex items-center gap-2 hover:bg-surface-subtle"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Reset Demo Data
            </button>
          </div>

          {/* Storage Counts */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {[
              { label: 'Patients', count: patientCount },
              { label: 'Vitals', count: vitalsCount },
              { label: 'Lab Orders', count: labCount },
              { label: 'Audit Logs', count: auditCount },
              { label: 'Sync Queue', count: syncQueueCount },
            ].map((item) => (
              <div
                key={item.label}
                className="bg-surface border border-outline rounded-xl p-4 space-y-1"
              >
                <span className="text-xs font-semibold text-on-surface-muted flex items-center gap-1.5">
                  <Database className="w-3.5 h-3.5 text-primary" />
                  {item.label}
                </span>
                <p className="font-mono text-2xl font-bold tabular-nums">{item.count}</p>
              </div>
            ))}
          </div>
        </main>
      </div>
    </div>
  );
}