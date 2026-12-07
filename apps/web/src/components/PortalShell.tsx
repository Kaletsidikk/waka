'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ChevronDown,
  KeyRound,
  LogOut,
  LucideIcon,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Shield,
  X,
} from 'lucide-react';
import { AuthUser } from '@eotc/shared-types';
import { apiFetch, ApiError, setSessionToken } from '@/lib/api';
import { WakaBrand, WakaCrossMark } from '@/components/WakaMotifs';
import { LanguageSwitcher, useI18n } from '@/lib/i18n';

export interface PortalNavItem {
  id: string;
  label: string;
  icon: LucideIcon;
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
  const [collapsed, setCollapsed] = useState(true);
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);
  const [showPwModal, setShowPwModal] = useState(false);

  useEffect(() => {
    if (!profileOpen) return;
    function handleOutside(e: MouseEvent) {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setProfileOpen(false);
    }
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [profileOpen]);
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

  const initials = user.fullName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');

  const renderSidebar = (isCollapsed: boolean, isMobile = false) => (
    <div
      className={`waka-glass-panel flex h-full flex-col justify-between transition-all duration-300 ${
        isCollapsed ? 'px-3 py-5' : 'px-4 py-6'
      }`}
    >
      <div className="space-y-7">
        <div
          className={`flex items-center ${
            isCollapsed ? 'flex-col gap-3' : 'justify-between gap-2'
          }`}
        >
          {isCollapsed ? (
            <div title={`${subtitle}`} className="flex items-center justify-center">
              <WakaCrossMark className="h-10 w-10 shrink-0" />
            </div>
          ) : (
            <WakaBrand subtitle={subtitle} />
          )}

          {!isMobile && (
            <button
              type="button"
              onClick={() => setCollapsed((prev) => !prev)}
              className="hidden rounded-xl border border-[#E5DFD0]/80 bg-white/60 p-1.5 text-[#626862] transition hover:border-[#B89552] hover:bg-white hover:text-[#244C3A] lg:inline-flex"
              aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {isCollapsed ? (
                <PanelLeftOpen className="h-4 w-4" />
              ) : (
                <PanelLeftClose className="h-4 w-4" />
              )}
            </button>
          )}

          {isMobile && (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg p-1.5 text-[#626862] hover:bg-[#FAF8F2] lg:hidden"
              aria-label="Close menu"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        <nav className="space-y-1.5" aria-label="Portal navigation">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                title={isCollapsed ? item.label : undefined}
                onClick={() => {
                  onSelectTab(item.id);
                  setMobileOpen(false);
                }}
                className={`group flex w-full items-center rounded-xl text-left text-sm font-medium transition-all duration-200 ${
                  isCollapsed ? 'justify-center px-2 py-3' : 'gap-3 px-3.5 py-2.5'
                } ${
                  active
                    ? 'bg-gradient-to-r from-[#244C3A] to-[#1B3B2D] text-[#FAF8F2] shadow-[0_8px_20px_-6px_rgba(36,76,58,0.45)]'
                    : 'text-[#292D29] hover:bg-white/80 hover:text-[#244C3A] hover:shadow-xs'
                }`}
              >
                <Icon
                  className={`h-4.5 w-4.5 shrink-0 transition-transform duration-200 group-hover:scale-105 ${
                    active ? 'text-[#E3C88D]' : 'text-[#244C3A]/75 group-hover:text-[#244C3A]'
                  }`}
                />
                {!isCollapsed && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-[#E5DFD0]/70 pt-4">
        {!isCollapsed && (
          <p className="px-1 text-center text-[11px] font-medium tracking-wide text-[#626862]">
            {subtitle}
          </p>
        )}
      </div>
    </div>
  );

  const activeNavLabel = navItems.find((n) => n.id === activeTab)?.label ?? subtitle;

  return (
    <div className="waka-lattice-bg relative flex min-h-screen bg-[#FAF8F2]">
      {/* Ambient background glow for glassmorphism */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-24 -top-24 h-96 w-96 rounded-full bg-[#244C3A]/10 blur-3xl" />
        <div className="absolute right-0 top-1/4 h-80 w-80 rounded-full bg-[#B89552]/14 blur-3xl" />
        <div className="absolute bottom-0 left-1/3 h-72 w-72 rounded-full bg-[#244C3A]/6 blur-3xl" />
      </div>

      {/* Desktop Sidebar */}
      <aside
        className={`relative z-20 hidden shrink-0 border-r border-[#E5DFD0]/75 transition-all duration-300 lg:sticky lg:top-0 lg:block lg:h-screen ${
          collapsed ? 'w-20' : 'w-68'
        }`}
      >
        {renderSidebar(collapsed, false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#292D29]/40 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 h-full w-72 max-w-[85vw] border-r border-[#E5DFD0]/75 shadow-xl">
            {renderSidebar(false, true)}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        {/* Top Bar (Hamburger on mobile, section title + action on desktop) */}
        <header className="waka-glass-panel sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-[#E5DFD0]/75 px-5 py-4 sm:px-8">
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

          <div className="flex items-center gap-3">
            {headerAction}

            <div ref={profileRef} className="relative">
              <button
                type="button"
                onClick={() => setProfileOpen((prev) => !prev)}
                aria-expanded={profileOpen}
                aria-haspopup="menu"
                aria-label="Open profile menu"
                className="group flex items-center gap-2 rounded-full border border-[#E5DFD0]/80 bg-white/75 p-1 pr-2.5 shadow-xs backdrop-blur-md transition hover:border-[#B89552] hover:bg-white"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#244C3A] to-[#1B3B2D] text-xs font-semibold text-[#FAF8F2] shadow-xs">
                  {initials || 'U'}
                </span>
                <span className="hidden max-w-32 truncate text-xs font-medium text-[#292D29] sm:inline">
                  {user.fullName}
                </span>
                <ChevronDown
                  className={`h-3.5 w-3.5 text-[#626862] transition-transform duration-200 ${
                    profileOpen ? 'rotate-180 text-[#244C3A]' : ''
                  }`}
                />
              </button>

              {profileOpen && (
                <div
                  role="menu"
                  className="waka-manuscript-card absolute right-0 mt-2.5 w-76 origin-top-right rounded-2xl p-4 shadow-xl"
                >
                  <div className="flex items-start gap-3 border-b border-[#E5DFD0]/70 pb-3.5">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#244C3A] to-[#1B3B2D] text-sm font-semibold text-[#FAF8F2]">
                      {initials || 'U'}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-semibold text-[#292D29]">
                        {user.fullName}
                      </div>
                      <div className="truncate text-xs text-[#626862]">{user.email}</div>
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        {user.roles.map((role) => (
                          <span
                            key={role}
                            className="inline-flex items-center gap-1 rounded-full border border-[#B89552]/40 bg-[#F3ECDC]/80 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#244C3A]"
                          >
                            <Shield className="h-2.5 w-2.5" />
                            {role.replace(/_/g, ' ')}
                          </span>
                        ))}
                        <span className="rounded-full bg-[#244C3A]/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#244C3A]">
                          {user.status}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-b border-[#E5DFD0]/70 py-3">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#626862]">
                      EN / አማ
                    </span>
                    <LanguageSwitcher />
                  </div>

                  <div className="mt-3 space-y-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        setShowPwModal(true);
                        setPwError(null);
                        setPwSuccess(false);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-[#292D29] transition hover:bg-white/80 hover:text-[#244C3A]"
                    >
                      <KeyRound className="h-4 w-4 text-[#244C3A]" />
                      <span>{hasPassword ? t.common.changePassword : t.common.setPassword}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        handleLogout();
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-red-700 transition hover:bg-red-50/80"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>{t.common.signOut}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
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
