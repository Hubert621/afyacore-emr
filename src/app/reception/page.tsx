'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  UserPlus,
  LogOut,
  CheckCircle2,
  Building2,
} from 'lucide-react';
import { db } from '../lib/db';
import { DEPARTMENTS, type Department, type Patient } from '../lib/types';
import RoleGuard, { getActiveUser } from '../components/RoleGuard';

export default function ReceptionPage() {
  const user = getActiveUser();
  const [fullName, setFullName] = useState('');
  const [age, setAge] = useState('');
  const [sex, setSex] = useState<'M' | 'F'>('F');
  const [phone, setPhone] = useState('');
  const [department, setDepartment] = useState<Department>('Internal Medicine');
  const [chiefComplaint, setChiefComplaint] = useState('');
  const [allergiesText, setAllergiesText] = useState('');
  const [savedMsg, setSavedMsg] = useState('');
  const [filterDept, setFilterDept] = useState<string>('ALL');
  const [filterDate, setFilterDate] = useState('');

  const patients = useLiveQuery(
    () => db.patients.orderBy('id').reverse().toArray(),
    [],
    [] as Patient[]
  );

  const visiblePatients = patients.filter((p) => {
    const matchDept = filterDept === 'ALL' || p.department === filterDept;
    const matchDate = !filterDate || p.registeredAt.slice(0, 10) === filterDate;
    return matchDept && matchDate;
  });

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
      wardBed: `${department} · Waiting`,
      department,
      status: 'WAITING',
      attendingDoctor: 'Unassigned',
      workingDiagnosis: chiefComplaint.trim(),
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
      latestNews2: 0,
      registeredAt: new Date().toISOString(),
    });

    await db.auditLogs.add({
      id: `audit-${Date.now()}`,
      timestamp: new Date().toISOString(),
      staffName: user?.fullName || 'Reception Desk',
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
    <RoleGuard allowed={['RECEPTIONIST']}>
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
            </nav>
          </div>

          <div className="border-t border-outline p-3 space-y-2">
            <div className="p-2.5 rounded-lg bg-surface-canvas border border-outline flex items-center justify-between">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center text-xs font-bold shrink-0">
                  RD
                </div>
                <div className="truncate">
                  <p className="text-xs font-semibold truncate">{user?.fullName || 'Reception'}</p>
                  <p className="text-[11px] font-semibold text-primary">Receptionist</p>
                </div>
              </div>
              <Link
                href="/"
                onClick={() => localStorage.removeItem('afyacore_active_user')}
                className="text-on-surface-muted hover:text-on-surface"
              >
                <LogOut className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </aside>

        {/* Main Column */}
        <div className="flex-1 flex flex-col min-w-0">
          <header className="h-[60px] bg-surface border-b border-outline px-6 flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm">
              <span className="text-on-surface-muted">{user?.hospital || 'AfyaCore'}</span>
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