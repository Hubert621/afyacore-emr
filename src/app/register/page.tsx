'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useLiveQuery } from 'dexie-react-hooks';
import { UserPlus, ArrowLeft, CheckCircle2, Building2 } from 'lucide-react';
import { db } from '../lib/db';
import { DEPARTMENTS, type Department, type Role } from '../lib/types';

export default function RegisterStaffPage() {
  const router = useRouter();
  const hospitals = useLiveQuery(() => db.hospitals.orderBy('name').toArray(), [], []);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<Role>('DOCTOR');
  const [department, setDepartment] = useState<Department>('Internal Medicine');
  const [selectedHospital, setSelectedHospital] = useState('__NEW__');
  const [customHospital, setCustomHospital] = useState('');
  const [pin, setPin] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    const hospitalName =
      selectedHospital === '__NEW__' ? customHospital.trim() : selectedHospital;

    if (!fullName.trim() || !email.trim() || !password.trim()) {
      setError('Please fill in your name, email, and password.');
      return;
    }
    if (!hospitalName) {
      setError('Please select or type your hospital name.');
      return;
    }
    if (!/^\d{4}$/.test(pin)) {
      setError('Quick PIN must be exactly 4 digits.');
      return;
    }

    const existing = await db.staff.where('email').equalsIgnoreCase(email.trim()).first();
    if (existing) {
      setError('An account with this email already exists.');
      return;
    }

    // Save hospital to the hospitals table if it doesn't exist yet
    const existingHospital = await db.hospitals
      .where('name')
      .equalsIgnoreCase(hospitalName)
      .first();
    if (!existingHospital) {
      await db.hospitals.add({
        id: `hosp-${Date.now()}`,
        name: hospitalName,
        createdAt: new Date().toISOString(),
      });
    }

    await db.staff.add({
      id: `staff-${Date.now()}`,
      fullName: fullName.trim(),
      email: email.trim().toLowerCase(),
      role,
      department: role === 'DOCTOR' || role === 'NURSE' ? department : undefined,
      hospital: hospitalName,
      pin,
      password,
      createdAt: new Date().toISOString(),
    });

    await db.auditLogs.add({
      id: `audit-${Date.now()}`,
      timestamp: new Date().toISOString(),
      staffName: fullName.trim(),
      actionType: 'STAFF_REGISTERED',
      reason: `Registered as ${role} at ${hospitalName}${
        role === 'DOCTOR' || role === 'NURSE' ? ` (${department})` : ''
      }`,
    });

    localStorage.setItem('afyacore_active_hospital', hospitalName);
    setSuccess(`Account created for ${fullName.trim()} at ${hospitalName}! Redirecting...`);
    setTimeout(() => router.push('/'), 1200);
  }

  return (
    <div className="min-h-screen bg-surface-canvas flex items-center justify-center p-6">
      <div className="w-full max-w-md bg-surface border border-outline rounded-2xl p-6 space-y-5">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="text-xs font-semibold text-on-surface-subtle hover:text-primary inline-flex items-center gap-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Sign In
          </Link>
          <span className="text-[11px] font-bold text-primary bg-primary-tint px-2.5 py-1 rounded-full">
            AfyaCore EMR
          </span>
        </div>

        <div>
          <h1 className="font-heading text-xl font-bold flex items-center gap-2">
            <UserPlus className="w-5 h-5 text-primary" />
            Create Staff Account
          </h1>
          <p className="text-xs text-on-surface-subtle mt-1">
            Accounts are stored in this browser's local Dexie.js database.
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-critical-tint border border-critical text-on-critical-tint text-xs font-semibold">
            {error}
          </div>
        )}
        {success && (
          <div className="p-3 rounded-lg bg-success-tint border border-success text-on-success-tint text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            {success}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5 text-sm">
          <div>
            <label className="block text-xs font-semibold mb-1">Full Name</label>
            <input
              type="text"
              placeholder="e.g., Dr. Jane Doe"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-outline bg-surface-canvas text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Email / Staff ID</label>
            <input
              type="email"
              placeholder="e.g., staff@hospital.org"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-outline bg-surface-canvas text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1 flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-primary" />
              Hospital / Facility
            </label>
            <select
              value={selectedHospital}
              onChange={(e) => setSelectedHospital(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-outline bg-surface-canvas text-sm"
            >
              {hospitals.map((h) => (
                <option key={h.id} value={h.name}>
                  {h.name}
                </option>
              ))}
              <option value="__NEW__">+ Add / type a different hospital</option>
            </select>
            {selectedHospital === '__NEW__' && (
              <input
                type="text"
                placeholder="Type hospital name (e.g., Central Medical Center)"
                value={customHospital}
                onChange={(e) => setCustomHospital(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-outline bg-surface-canvas text-sm mt-2"
              />
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Role</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as Role)}
              className="w-full h-10 px-3 rounded-lg border border-outline bg-surface-canvas text-sm"
            >
              <option value="RECEPTIONIST">Receptionist</option>
              <option value="DOCTOR">Doctor</option>
              <option value="NURSE">Nurse</option>
              <option value="LAB_TECH">Lab Technician</option>
              <option value="HOSPITAL_ADMIN">Hospital Admin</option>
              <option value="TECH_ADMIN">Tech Admin</option>
            </select>
          </div>

          {(role === 'DOCTOR' || role === 'NURSE') && (
            <div>
              <label className="block text-xs font-semibold mb-1">Department</label>
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value as Department)}
                className="w-full h-10 px-3 rounded-lg border border-outline bg-surface-canvas text-sm"
              >
                {DEPARTMENTS.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">4-Digit Quick PIN</label>
              <input
                type="password"
                maxLength={4}
                inputMode="numeric"
                placeholder="1234"
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                className="w-full h-10 px-3 rounded-lg border border-outline bg-surface-canvas font-mono text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Password</label>
              <input
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-outline bg-surface-canvas text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full h-10 rounded-lg bg-primary text-white font-semibold text-sm hover:opacity-95"
          >
            Create Account
          </button>
        </form>
      </div>
    </div>
  );
}