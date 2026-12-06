'use client';

import { useState } from 'react';
import { RoleName } from '@eotc/shared-types';
import { apiFetch, ApiError } from '@/lib/api';
import { useI18n } from '@/lib/i18n';

interface EditableUser {
  id: string;
  fullName: string;
  email: string;
  roles: RoleName[];
}

interface Props {
  user: EditableUser;
  isSuperAdmin: boolean;
  onClose: () => void;
  onUpdated: () => void;
}

const ALL_ROLES: { value: RoleName; label: string; superAdminOnly?: boolean }[] = [
  { value: RoleName.STUDENT, label: 'Student' },
  { value: RoleName.TEACHER, label: 'Teacher' },
  { value: RoleName.SCHOOL_ADMIN, label: 'School Administrator', superAdminOnly: true },
  { value: RoleName.SUPER_ADMIN, label: 'Super Administrator', superAdminOnly: true },
];

export function EditUserModal({ user, isSuperAdmin, onClose, onUpdated }: Props) {
  const { t } = useI18n();
  const [fullName, setFullName] = useState(user.fullName);
  const [email, setEmail] = useState(user.email);
  const [selectedRoles, setSelectedRoles] = useState<RoleName[]>(user.roles);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const availableRoles = ALL_ROLES.filter((r) => isSuperAdmin || !r.superAdminOnly);

  function toggleRole(role: RoleName) {
    setSelectedRoles((prev) =>
      prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role],
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (selectedRoles.length === 0) {
      setError('Select at least one role');
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      await apiFetch(`/users/${user.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          fullName,
          email,
          roles: selectedRoles,
        }),
      });
      onUpdated();
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to update user');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#292D29]/40 p-4 backdrop-blur-xs">
      <div className="waka-manuscript-card w-full max-w-md rounded-2xl p-6 sm:p-8">
        <div className="flex items-center justify-between">
          <h2 className="font-serif-waka text-xl font-semibold text-[#292D29]">
            {t.common.edit} — {user.fullName}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="text-sm text-[#626862] hover:text-[#292D29]"
          >
            ✕
          </button>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#626862]">
              {t.common.fullName}
            </label>
            <input
              type="text"
              required
              minLength={2}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#E5DFD0] bg-[#FAF8F2]/60 px-3.5 py-2 text-sm focus:border-[#244C3A] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#626862]">
              {t.common.email}
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#E5DFD0] bg-[#FAF8F2]/60 px-3.5 py-2 text-sm focus:border-[#244C3A] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#626862]">
              {t.admin.users.rolesLabel}
            </label>
            <div className="mt-2 space-y-2">
              {availableRoles.map((role) => (
                <label key={role.value} className="flex items-center gap-2.5 text-sm text-[#292D29]">
                  <input
                    type="checkbox"
                    checked={selectedRoles.includes(role.value)}
                    onChange={() => toggleRole(role.value)}
                    className="rounded border-[#E5DFD0] text-[#244C3A] focus:ring-[#244C3A]"
                  />
                  {role.label}
                </label>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#E5DFD0] px-4 py-2 text-sm font-medium text-[#626862] hover:bg-[#FAF8F2]"
            >
              {t.common.cancel}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-[#244C3A] px-4 py-2 text-sm font-semibold text-[#FAF8F2] hover:bg-[#1B3B2D] disabled:opacity-50"
            >
              {submitting ? t.common.saving : t.common.saveChanges}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
