'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AuthUser } from '@eotc/shared-types';
import { apiFetch, ApiError, setSessionToken } from '@/lib/api';
import { WakaBrand } from '@/components/WakaMotifs';
import { LanguageSwitcher, useI18n } from '@/lib/i18n';

interface PortalHeaderProps {
  title: string;
  user: AuthUser;
}

export function PortalHeader({ title, user }: PortalHeaderProps) {
  const { t } = useI18n();
  const router = useRouter();
  const [showPwModal, setShowPwModal] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwError, setPwError] = useState<string | null>(null);
  const [pwSuccess, setPwSuccess] = useState(false);
  const [saving, setSaving] = useState(false);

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
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setPwSuccess(true);
      setCurrentPassword('');
      setNewPassword('');
    } catch (err) {
      setPwError(err instanceof ApiError ? err.message : 'Failed to update password');
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <header className="border-b border-[#E5DFD0] bg-white/90 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-4 sm:px-8">
          <WakaBrand subtitle={title} />

          <div className="flex flex-wrap items-center gap-3">
            <LanguageSwitcher />
            <div className="hidden text-right sm:block">
              <div className="text-sm font-medium text-[#292D29]">{user.fullName}</div>
              <div className="text-xs text-[#626862]">{user.email}</div>
            </div>
            <button
              type="button"
              onClick={() => {
                setShowPwModal(true);
                setPwError(null);
                setPwSuccess(false);
              }}
              className="rounded-xl border border-[#E5DFD0] bg-[#FAF8F2] px-3.5 py-2 text-xs font-medium text-[#292D29] transition hover:border-[#B89552] hover:bg-white"
            >
              {t.common.changePassword}
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-xl border border-[#E5DFD0] px-3.5 py-2 text-xs font-medium text-[#626862] transition hover:border-[#244C3A] hover:text-[#244C3A]"
            >
              {t.common.signOut}
            </button>
          </div>
        </div>
      </header>

      {showPwModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#292D29]/40 p-4 backdrop-blur-xs">
          <div className="waka-manuscript-card w-full max-w-md rounded-2xl p-6 sm:p-8">
            <div className="flex items-center justify-between">
              <h2 className="font-serif-waka text-xl font-semibold text-[#292D29]">
                {t.common.changePassword}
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
    </>
  );
}
