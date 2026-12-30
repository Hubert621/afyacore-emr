'use client';

import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import {
  Menu,
  X,
  PanelLeftClose,
  PanelLeftOpen,
  LogOut,
  CheckCircle2,
} from 'lucide-react';
import { getActiveUser } from './RoleGuard';

export default function AppShell({
  title,
  navLabel,
  navHref,
  navIcon,
  initials,
  roleLabel,
  badgeCount,
  children,
}: {
  title: string;
  navLabel: string;
  navHref: string;
  navIcon: ReactNode;
  initials: string;
  roleLabel: string;
  badgeCount?: number;
  children: ReactNode;
}) {
  const user = getActiveUser();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  return (
    <div className="min-h-screen flex bg-surface-canvas text-on-surface overflow-x-hidden">
      {/* Mobile Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Retractable Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 bg-surface border-r border-outline flex flex-col justify-between transition-all duration-200 lg:static lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0 w-[240px]' : '-translate-x-full w-[240px]'
        } ${sidebarCollapsed ? 'lg:w-[72px]' : 'lg:w-[240px]'}`}
      >
        <div>
          <div className="h-[60px] px-4 border-b border-outline flex items-center justify-between">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-7 h-7 rounded bg-primary flex items-center justify-center text-white font-bold shrink-0">
                +
              </div>
              {!sidebarCollapsed && (
                <span className="font-heading font-bold text-base truncate">AfyaCore</span>
              )}
            </div>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="lg:hidden p-1 rounded hover:bg-surface-subtle text-on-surface-muted"
              aria-label="Close sidebar"
            >
              <X className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={() => setSidebarCollapsed((v) => !v)}
              className="hidden lg:inline-flex p-1 rounded hover:bg-surface-subtle text-on-surface-muted"
              aria-label="Toggle sidebar"
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="w-4 h-4" />
              ) : (
                <PanelLeftClose className="w-4 h-4" />
              )}
            </button>
          </div>

          <nav className="py-3 flex flex-col gap-1 px-3">
            <Link
              href={navHref}
              onClick={() => setMobileMenuOpen(false)}
              className={`h-10 px-3 rounded-lg bg-primary-tint text-primary font-semibold text-sm flex items-center gap-2.5 ${
                sidebarCollapsed ? 'lg:justify-center lg:px-0' : ''
              }`}
              title={navLabel}
            >
              <span className="shrink-0">{navIcon}</span>
              <span className={sidebarCollapsed ? 'lg:hidden' : 'truncate'}>{navLabel}</span>
              {typeof badgeCount === 'number' && !sidebarCollapsed && (
                <span className="ml-auto text-[11px] bg-primary text-white px-2 py-0.5 rounded-full">
                  {badgeCount}
                </span>
              )}
            </Link>
          </nav>
        </div>

        <div className="border-t border-outline p-3">
          <div
            className={`p-2.5 rounded-lg bg-surface-canvas border border-outline flex items-center ${
              sidebarCollapsed ? 'lg:justify-center' : 'justify-between'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center text-xs font-bold shrink-0">
                {initials}
              </div>
              <div className={`truncate ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
                <p className="text-xs font-semibold truncate">{user?.fullName || roleLabel}</p>
                <p className="text-[11px] font-semibold text-primary truncate">
                  {user?.department || roleLabel}
                </p>
              </div>
            </div>
            <Link
              href="/"
              onClick={() => localStorage.removeItem('afyacore_active_user')}
              className={`text-on-surface-muted hover:text-on-surface shrink-0 ${
                sidebarCollapsed ? 'lg:hidden' : ''
              }`}
              title="Sign out"
            >
              <LogOut className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0 w-full">
        <header className="h-[60px] bg-surface border-b border-outline px-4 sm:px-6 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0 text-sm">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-1.5 -ml-1.5 rounded-lg hover:bg-surface-subtle text-on-surface"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="hidden sm:inline text-on-surface-muted truncate">
              {user?.hospital || 'AfyaCore'}
            </span>
            <span className="hidden sm:inline text-on-surface-muted">/</span>
            <span className="font-semibold truncate">{title}</span>
          </div>

          <div className="h-8 px-2.5 sm:px-3 rounded-full bg-success-tint border border-success text-on-success-tint flex items-center gap-1.5 text-[11px] sm:text-xs font-semibold shrink-0">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">Offline Cache Ready</span>
            <span className="sm:hidden">Offline</span>
          </div>
        </header>

        <main className="p-4 sm:p-6 max-w-[1440px] w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}