'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  UserPlus,
  ClipboardList,
  Activity,
  FlaskConical,
  BarChart3,
  Cpu,
  Lock,
  LogOut,
  CheckCircle2,
  Building2,
} from 'lucide-react';
import { db } from '../lib/db';
import { DEPARTMENTS, type Department, type Patient } from '../lib/types';

export default function ReceptionPage() {
  const [fullName, setFullName] = useState('');
  const [age, setAge] = useState('');
  const [sex, setSex] = useState<'M' | 'F'>('F');
  const [phone, setPhone] = useState('');
  const [department, setDepartment] = useState<Department>('Internal Medicine');
  const [chiefComplaint, setChiefComplaint] = useState('');
  const [allergiesText, setAllergiesText] = useState('');
  const [savedMsg, setSavedMsg] = useState('');
  const [filterDept, setFilterDept] = useState<string>('ALL');

  const patients = useLiveQuery(
    () => db.patients.orderBy('id').reverse().toArray(),
    [],
    [] as Patient[]
  );

  const visiblePatients =
    filterDept === 'ALL'
      ? patients
      : patients.filter((p) => p.department === filterDept);

  async function handleRegisterPatient(e: React.FormEvent) {
    e.preventDefault();
    if (!fullName.trim() || !age || !chiefComplaint.trim()) return;

    const mrnSuffix = String(Math.floor(1000 + Math.random() * 9000));
    const mrn = `MRN-2026-${mrnSuffix}`;
    const newId = `pat-${Date.now()}`;

    await db.patients.add({
      id: newId,
      mrn,
      fullName: fullName.trim(),
      age: Number(age),
      sex,
      phone: phone.trim() || undefined,
      bed: 'Waiting',
      ward: department,
      department,
      status: 'WAITING',
      chiefComplaint: chiefComplaint.trim(),
      allergies: allergiesText
        .split(',')
        .map((a) => a.trim())
        .filter(Boolean)
        .map((substance) => ({
          substance,
          severity: 'HIGH' as const,
          reaction: 'Reported at registration',
        })),
      wardBed: `${department} · Waiting`,
      attendingDoctor: 'Unassigned',
      workingDiagnosis: chiefComplaint.trim(),
      latestNews2: 0,
      registeredAt: new Date().toISOString(),
    });

    await db.auditLogs.add({
      id: `audit-${Date.now()}`,
      timestamp: new Date().toISOString(),
      staffName: 'Reception Desk',
      actionType: 'PATIENT_REGISTERED',
      patientMrn: mrn,
      reason: `Registered ${fullName.trim()} and routed to ${department}`,
    });

    setSavedMsg(`Registered ${fullName.trim()} (${mrn}) → ${department}`);
    setFullName('');
    setAge('');
    setPhone('');
    setChiefComplaint('');
    setAllergiesText('');
    setTimeout(() => setSavedMsg(''), 3500);
  }

  return (
    <div className="min-h-screen flex bg-surface-canvas text-on-surface">
      {/* Sidebar */}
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
              href="/reception"
              className="h-10 px-3 rounded-lg bg-primary-tint text-primary font-semibold text-sm flex items-center gap-2.5"
            >
              <UserPlus className="w-4 h-4" />
              Reception Desk
            </Link>
            <Link
              href="/doctor"
              className="h-10 px-3 rounded-lg text-on-surface-subtle hover:bg-surface-subtle text-sm flex items-center gap-2.5"
            >
              <ClipboardList className="w-4 h-4" />
              Doctor Board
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
              className="h-10 px-3 rounded-lg text-on-surface-subtle hover:bg-surface-subtle text-sm flex items-center gap-2.5"
            >
              <Cpu className="w-4 h-4" />
              Tech Admin
            </Link>
          </nav>
        </div>

        <div className="border-t border-outline p-3 space-y-2">
          <Link
            href="/register"
            className="h-9 px-3 rounded-lg text-primary bg-primary-tint text-xs font-semibold flex items-center gap-2"
          >
            <UserPlus className="w-3.5 h-3.5" />
            Register Staff
          </Link>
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
                RD
              </div>
              <div>
                <p className="text-xs font-semibold">Front Desk</p>
                <p className="text-[11px] font-semibold text-primary">Receptionist</p>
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
            <span className="text-on-surface-muted">Front Desk</span>
            <span className="text-on-surface-muted">/</span>
            <span className="font-semibold">Patient Registration & Department Routing</span>
          </div>
          <div className="h-8 px-3 rounded-full bg-success-tint border border-success text-on-success-tint flex items-center gap-2 text-xs font-semibold">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Offline Cache Ready</span>
          </div>
        </header>

        <main className="p-6 max-w-[1440px] w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Registration Form */}
          <section className="lg:col-span-5 bg-surface border border-outline rounded-xl p-5 space-y-4 h-fit">
            <h1 className="font-heading text-lg font-bold">Register New Patient</h1>

            {savedMsg && (
              <div className="p-3 rounded-lg bg-success-tint border border-success text-on-success-tint text-xs font-semibold">
                {savedMsg}
              </div>
            )}

            <form onSubmit={handleRegisterPatient} className="space-y-3 text-sm">
              <div>
                <label className="block text-xs font-semibold mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Jean Claude Habimana"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-outline bg-surface-canvas"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Age *</label>
                  <input
                    type="number"
                    required
                    min={0}
                    max={120}
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-outline bg-surface-canvas font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Sex *</label>
                  <select
                    value={sex}
                    onChange={(e) => setSex(e.target.value as 'M' | 'F')}
                    className="w-full h-10 px-3 rounded-lg border border-outline bg-surface-canvas"
                  >
                    <option value="F">Female</option>
                    <option value="M">Male</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Phone</label>
                  <input
                    type="tel"
                    placeholder="078..."
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-outline bg-surface-canvas font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1 flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-primary" />
                  Route to Department *
                </label>
                <select
                  value={department}
                  onChange={(e) => setDepartment(e.target.value as Department)}
                  className="w-full h-10 px-3 rounded-lg border border-outline bg-surface-canvas"
                >
                  {DEPARTMENTS.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Chief Complaint *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Persistent headache and blurred vision"
                  value={chiefComplaint}
                  onChange={(e) => setChiefComplaint(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-outline bg-surface-canvas"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">
                  Known Allergies (comma-separated)
                </label>
                <input
                  type="text"
                  placeholder="e.g., Penicillin, Sulfa"
                  value={allergiesText}
                  onChange={(e) => setAllergiesText(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-outline bg-surface-canvas"
                />
              </div>

              <button
                type="submit"
                className="w-full h-10 rounded-lg bg-primary text-white font-semibold hover:opacity-95"
              >
                Register & Send to Department Queue
              </button>
            </form>
          </section>

          {/* Department Waiting Queue */}
          <section className="lg:col-span-7 bg-surface border border-outline rounded-xl overflow-hidden flex flex-col">
            <div className="px-4 py-3 bg-surface-subtle border-b border-outline flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xs font-bold">
                Registered Patients & Waiting Queue ({visiblePatients.length})
              </h2>
              <select
                value={filterDept}
                onChange={(e) => setFilterDept(e.target.value)}
                className="h-8 px-2.5 rounded-lg border border-outline bg-surface text-xs"
              >
                <option value="ALL">All Departments</option>
                {DEPARTMENTS.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>

            <div className="divide-y divide-outline">
              {visiblePatients.map((p) => (
                <div key={p.id} className="p-4 flex items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-primary">
                        {p.mrn}
                      </span>
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-warning-tint text-warning">
                        {p.status}
                      </span>
                    </div>
                    <p className="font-semibold text-sm mt-0.5">
                      {p.fullName} · {p.age}{p.sex}
                    </p>
                    <p className="text-xs text-on-surface-subtle">{p.chiefComplaint}</p>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-semibold bg-surface-subtle border border-outline px-2.5 py-1 rounded-lg">
                      {p.department}
                    </span>
                  </div>
                </div>
              ))}
              {visiblePatients.length === 0 && (
                <p className="p-8 text-xs text-on-surface-muted text-center">
                  No patients registered yet. Use the form on the left to add the first patient.
                </p>
              )}
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}