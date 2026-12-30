'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Role } from '../lib/types';

export const ROLE_HOME: Record<Role, string> = {
  RECEPTIONIST: '/reception',
  DOCTOR: '/doctor',
  NURSE: '/nurse',
  LAB_TECH: '/lab',
  HOSPITAL_ADMIN: '/admin',
  TECH_ADMIN: '/tech-admin',
};

export interface ActiveUser {
  id: string;
  fullName: string;
  email: string;
  role: Role;
  department?: string;
  hospital: string;
}

export function getActiveUser(): ActiveUser | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem('afyacore_active_user');
    return raw ? (JSON.parse(raw) as ActiveUser) : null;
  } catch {
    return null;
  }
}

export default function RoleGuard({
  allowed,
  children,
}: {
  allowed: Role[];
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    const user = getActiveUser();
    if (!user) {
      router.replace('/');
      return;
    }
    if (!allowed.includes(user.role)) {
      router.replace(ROLE_HOME[user.role] ?? '/');
      return;
    }
    setAuthorized(true);
  }, [allowed, router]);

  if (!authorized) {
    return (
      <div className="min-h-screen bg-surface-canvas flex items-center justify-center text-sm text-on-surface-subtle">
        Verifying workspace access...
      </div>
    );
  }

  return <>{children}</>;
}