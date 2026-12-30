'use client';

import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { UserPlus, RefreshCw, Building2 } from 'lucide-react';
import { db } from '../lib/db';
import { DEPARTMENTS, type Department, type Patient } from '../lib/types';
import RoleGuard, { getActiveUser } from '../components/RoleGuard';
import AppShell from '../components/AppShell';

export default function ReceptionPage() {
  const user = getActiveUser();
  const [mode, setMode] = useState<'NEW' | 'RETURNING'>('NEW');

  // New patient form
  const [fullName, setFullName] = useState('');
  const [age, setAge] = useState('');
  const [sex, setSex] = useState<'M' | 'F'>('F');
  const [phone, setPhone] = useState('');
  const [department, setDepartment] = useState<Department>('Internal Medicine');
  const [chiefComplaint, setChiefComplaint] = useState('');
  const [allergiesText, setAllergiesText] = useState('');

  // Returning patient lookup
  const [returningSearch, setReturningSearch] = useState('');
  const [selectedReturningId, setSelectedReturningId] = useState('');

  const [savedMsg, setSavedMsg] = useState('');
  const [filterDept, setFilterDept] = useState<string>('ALL');
  const [filterDate, setFilterDate] = useState('');

  const patients = useLiveQuery(
    () => db.patients.orderBy('id').reverse().toArray(),
    [],
    [] as Patient[]
  );

  const returningMatches = patients.filter((p) => {
    const q = returningSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      p.fullName.toLowerCase().includes(q) ||
      p.mrn.toLowerCase().includes(q) ||
      (p.phone ?? '').toLowerCase().includes(q)
    );
  });

  const selectedReturning = patients.find((p) => p.id === selectedReturningId);

  const visiblePatients = patients.filter((p) => {
    const matchDept = filterDept === 'ALL' || p.department === filterDept;
    const matchDate = !filterDate || p.registeredAt.slice(0, 10) === filterDate;
    return matchDept && matchDate;
  });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!chiefComplaint.trim()) return;

    if (mode === 'RETURNING') {
      if (!selectedReturning) return;
      const now = new Date().toISOString();

      await db.patients.update(selectedReturning.id, {
        department,
        ward: department,
        wardBed: `${department} · Waiting`,
        status: 'WAITING',
        chiefComplaint: chiefComplaint.trim(),
        workingDiagnosis: chiefComplaint.trim(),
        registeredAt: now,
      });

      await db.auditLogs.add({
        id: `audit-${Date.now()}`,
        timestamp: now,
        staffName: user?.fullName || 'Reception Desk',
        actionType: 'PATIENT_REGISTERED',
        patientMrn: selectedReturning.mrn,
        reason: `Returning visit for ${selectedReturning.fullName} → ${department} (${chiefComplaint.trim()})`,
      });

      // Log a visit divider note in the patient's unified timeline
      await db.comments.add({
        id: `cmt-${Date.now()}`,
        patientId: selectedReturning.id,
        role: 'RECEPTIONIST',
        authorName: user?.fullName || 'Reception Desk',
        text: `Returning visit checked in to ${department}. Chief complaint: ${chiefComplaint.trim()}`,
        createdAt: now,
      });

      setSavedMsg(
        `Returning visit linked to ${selectedReturning.fullName} (${selectedReturning.mrn}) → ${department}`
      );
      setChiefComplaint('');
      setSelectedReturningId('');
      setReturningSearch('');
      setTimeout(() => setSavedMsg(''), 4000);
      return;
    }

    if (!fullName.trim() || !age) return;
    const mrn = `MRN-2026-${String(Math.floor(1000 + Math.random() * 9000))}`;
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
      <AppShell
        title="Registration & Returning Patients"
        navLabel="Reception Desk"
        navHref="/reception"
        navIcon={<UserPlus className="w-4 h-4" />}
        initials="RD"
        roleLabel="Receptionist"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Registration / Returning Check-in Form */}
          <section className="lg:col-span-5 bg-surface border border-outline rounded-xl p-5 space-y-4 h-fit">
            <div className="grid grid-cols-2 gap-1 p-1 bg-surface-subtle rounded-lg">
              <button
                type="button"
                onClick={() => setMode('NEW')}
                className={`h-9 rounded-md text-xs font-semibold inline-flex items-center justify-center gap-1.5 ${
                  mode === 'NEW' ? 'bg-surface shadow-sm text-primary' : 'text-on-surface-muted'
                }`}
              >
                <UserPlus className="w-3.5 h-3.5" />
                New Patient
              </button>
              <button
                type="button"
                onClick={() => setMode('RETURNING')}
                className={`h-9 rounded-md text-xs font-semibold inline-flex items-center justify-center gap-1.5 ${
                  mode === 'RETURNING'
                    ? 'bg-surface shadow-sm text-primary'
                    : 'text-on-surface-muted'
                }`}
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Returning Patient
              </button>
            </div>

            {savedMsg && (
              <div className="p-3 rounded-lg bg-success-tint border border-success text-on-success-tint text-xs font-semibold">
                {savedMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3 text-sm">
              {mode === 'RETURNING' ? (
                <div className="space-y-2">
                  <label className="block text-xs font-semibold">
                    Find Existing Patient (Name, MRN, or Phone)
                  </label>
                  <input
                    type="text"
                    placeholder="Search MRN-2026-... or name"
                    value={returningSearch}
                    onChange={(e) => setReturningSearch(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-outline bg-surface-canvas text-xs"
                  />
                  <div className="max-h-40 overflow-y-auto border border-outline rounded-lg divide-y divide-outline">
                    {returningMatches.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          setSelectedReturningId(p.id);
                          setDepartment(p.department);
                        }}
                        className={`w-full text-left px-3 py-2 text-xs ${
                          selectedReturningId === p.id
                            ? 'bg-primary-tint text-primary font-semibold'
                            : 'hover:bg-surface-subtle'
                        }`}
                      >
                        <span className="font-mono font-semibold">{p.mrn}</span> — {p.fullName} (
                        {p.age}
                        {p.sex})
                      </button>
                    ))}
                    {returningMatches.length === 0 && (
                      <p className="p-3 text-xs text-on-surface-muted text-center">
                        No matching patients found.
                      </p>
                    )}
                  </div>
                </div>
              ) : (
                <>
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
                </>
              )}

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

              <button
                type="submit"
                disabled={mode === 'RETURNING' && !selectedReturning}
                className="w-full h-10 rounded-lg bg-primary text-white font-semibold hover:opacity-95 disabled:opacity-50"
              >
                {mode === 'RETURNING'
                  ? 'Check In Returning Patient (Keep History)'
                  : 'Register & Send to Queue'}
              </button>
            </form>
          </section>

          {/* Responsive Patient Table */}
          <section className="lg:col-span-7 bg-surface border border-outline rounded-xl overflow-hidden flex flex-col">
            <div className="px-4 py-3 bg-surface-subtle border-b border-outline flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xs font-bold">
                Patients ({visiblePatients.length})
              </h2>
              <div className="flex flex-wrap items-center gap-2">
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
                <input
                  type="date"
                  value={filterDate}
                  onChange={(e) => setFilterDate(e.target.value)}
                  className="h-8 px-2.5 rounded-lg border border-outline bg-surface text-xs"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[600px]">
                <thead>
                  <tr className="border-b border-outline text-[11px] font-bold uppercase text-on-surface-muted bg-surface-subtle/50">
                    <th className="py-2.5 px-4">MRN</th>
                    <th className="py-2.5 px-4">Patient</th>
                    <th className="py-2.5 px-4">Department</th>
                    <th className="py-2.5 px-4">Status</th>
                    <th className="py-2.5 px-4">Updated</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline text-xs">
                  {visiblePatients.map((p) => (
                    <tr key={p.id} className="hover:bg-surface-subtle/40">
                      <td className="py-3 px-4 font-mono font-semibold text-primary whitespace-nowrap">
                        {p.mrn}
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-semibold text-sm whitespace-nowrap">
                          {p.fullName} · {p.age}
                          {p.sex}
                        </p>
                        <p className="text-on-surface-subtle truncate max-w-[200px]">
                          {p.chiefComplaint}
                        </p>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">{p.department}</td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-warning-tint text-warning">
                          {p.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono text-on-surface-muted whitespace-nowrap">
                        {p.registeredAt.slice(0, 10)}
                      </td>
                    </tr>
                  ))}
                  {visiblePatients.length === 0 && (
                    <tr>
                      <td colSpan={5} className="p-8 text-center text-on-surface-muted">
                        No patients match the selected filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </AppShell>
    </RoleGuard>
  );
}