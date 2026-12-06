'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Menu, X } from 'lucide-react';
import { AuthUser } from '@eotc/shared-types';
import { apiFetch, ApiError, setSessionToken } from '@/lib/api';
import { WakaBrand } from '@/components/WakaMotifs';
import { LanguageSwitcher, useI18n } from '@/lib/i18n';

export interface PortalNavItem {
  id: string;
  label: string;
  badge?: number | string;
}

interface PortalShellProps {
  subtitle: string;
  user: AuthUser;
  navItems: PortalNavItem[];
  activeTab: string;
  onSelectTab: (id: string) => void;
  headerAction?: React.ReactNode;
  children: React.ReactNode;
}

export function PortalShell({
  subtitle,
  user,
  navItems,
  activeTab,
  onSelectTab,
  headerAction,
  children,
}: PortalShellProps) {
  const { t } = useI18n();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [showPwModal, setShowPwModal] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwError, setPwError] = useState<string | null>(null);
  const [pwSuccess, setPwSuccess] = useState(false);
  const [saving, setSaving] = useState(false);
  const [hasPassword, setHasPassword] = useState(user.hasPassword !== false);

  async function handleLogout() {
    try {
      await apiFetch('/auth/logout', { method: 'POST' });
    } catch {
      // Session may already be expired or revoked; still redirect to login
    } finally {
      setSessionToken(null);
      router.push('/login');
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setPwError(null);
    setPwSuccess(false);
    setSaving(true);
    try {
      await apiFetch('/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({
          currentPassword: hasPassword ? currentPassword : '',
          newPassword,
        }),
      });
      setPwSuccess(true);
      setHasPassword(true);
      setCurrentPassword('');
      setNewPassword('');
    } catch (err) {
      setPwError(err instanceof ApiError ? err.message : 'Failed to update password');
    } finally {
      setSaving(false);
    }
  }

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-white px-5 py-6">
      <div className="space-y-8">
        <div className="flex items-center justify-between">
          <WakaBrand subtitle={subtitle} />
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-lg p-1.5 text-[#626862] hover:bg-[#FAF8F2] lg:hidden"
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="space-y-1.5" aria-label="Portal navigation">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectTab(item.id);
                  setMobileOpen(false);
                }}
                className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition ${
                  active
                    ? 'bg-[#244C3A] text-[#FAF8F2] shadow-xs'
                    : 'text-[#292D29] hover:bg-[#FAF8F2]'
                }`}
              >
                <span className="truncate">{item.label}</span>
                {item.badge !== undefined && (
                  <span
                    className={`ml-2 rounded-full px-2 py-0.5 text-xs font-semibold ${
                      active
                        ? 'bg-[#B89552] text-[#18261F]'
                        : 'bg-[#F3ECDC] text-[#244C3A]'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="space-y-4 border-t border-[#E5DFD0] pt-5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#626862]">
            EN / አማ
          </span>
          <LanguageSwitcher />
        </div>

        <div className="rounded-xl bg-[#FAF8F2] p-3">
          <div className="truncate text-sm font-medium text-[#292D29]">{user.fullName}</div>
          <div className="truncate text-xs text-[#626862]">{user.email}</div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              setShowPwModal(true);
              setPwError(null);
              setPwSuccess(false);
              setMobileOpen(false);
            }}
            className="rounded-xl border border-[#E5DFD0] bg-[#FAF8F2] px-2.5 py-2 text-xs font-medium text-[#292D29] transition hover:border-[#B89552]"
          >
            {hasPassword ? t.common.changePassword : t.common.setPassword}
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="rounded-xl border border-[#E5DFD0] px-2.5 py-2 text-xs font-medium text-[#626862] transition hover:border-[#244C3A] hover:text-[#244C3A]"
          >
            {t.common.signOut}
          </button>
        </div>
      </div>
    </div>
  );

  const activeNavLabel = navItems.find((n) => n.id === activeTab)?.label ?? subtitle;

  return (
    <div className="flex min-h-screen bg-[#FAF8F2]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-68 shrink-0 border-r border-[#E5DFD0] lg:sticky lg:top-0 lg:block lg:h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#292D29]/40 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 h-full w-72 max-w-[85vw] border-r border-[#E5DFD0] shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar (Hamburger on mobile, section title + action on desktop) */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-[#E5DFD0] bg-white/90 px-5 py-4 backdrop-blur-sm sm:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-xl border border-[#E5DFD0] bg-[#FAF8F2] p-2 text-[#244C3A] hover:border-[#B89552] lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="font-serif-waka text-xl font-semibold text-[#292D29] sm:text-2xl">
              {activeNavLabel}
            </h1>
          </div>

          <div className="flex items-center gap-3">{headerAction}</div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 space-y-8 px-5 py-8 sm:px-8">
          {children}
        </main>
      </div>

      {showPwModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#292D29]/40 p-4 backdrop-blur-xs">
          <div className="waka-manuscript-card w-full max-w-md rounded-2xl p-6 sm:p-8">
            <div className="flex items-center justify-between">
              <h2 className="font-serif-waka text-xl font-semibold text-[#292D29]">
                {hasPassword ? t.common.changePassword : t.common.setPassword}
              </h2>
              <button
                type="button"
                onClick={() => setShowPwModal(false)}
                className="text-sm text-[#626862] hover:text-[#292D29]"
              >
                ✕
              </button>
            </div>

            {pwError && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800">
                {pwError}
              </div>
            )}
            {pwSuccess && (
              <div className="mt-4 rounded-xl border border-[#244C3A]/20 bg-[#244C3A]/5 px-3.5 py-2.5 text-sm text-[#244C3A]">
                {t.common.passwordUpdated}
              </div>
            )}

            <form onSubmit={handleChangePassword} className="mt-5 space-y-4">
              {hasPassword && (
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#626862]">
                    {t.common.currentPassword}
                  </label>
                  <input
                    type="password"
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-[#E5DFD0] bg-[#FAF8F2]/60 px-3.5 py-2 text-sm focus:border-[#244C3A] focus:bg-white focus:outline-none"
                  />
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#626862]">
                  {t.common.newPassword}
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#E5DFD0] bg-[#FAF8F2]/60 px-3.5 py-2 text-sm focus:border-[#244C3A] focus:bg-white focus:outline-none"
                  placeholder={t.common.min8Chars}
                />
              </div>
              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPwModal(false)}
                  className="rounded-xl border border-[#E5DFD0] px-4 py-2 text-sm font-medium text-[#626862] hover:bg-[#FAF8F2]"
                >
                  {t.common.close}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#244C3A] px-4 py-2 text-sm font-semibold text-[#FAF8F2] hover:bg-[#1B3B2D] disabled:opacity-50"
                >
                  {saving ? t.common.updating : t.common.updatePassword}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
