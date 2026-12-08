'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowUpRight,
  BookOpen,
  CalendarClock,
  ClipboardList,
  CreditCard,
  FileText,
  GraduationCap,
  MoreVertical,
  Pencil,
  ShieldCheck,
  ShieldOff,
  UserCheck,
  Users,
  UserX,
  Video,
} from 'lucide-react';
import { AuthUser, RoleName, UserStatus } from '@eotc/shared-types';
import { apiFetch, ApiError } from '@/lib/api';
import { PortalShell } from '@/components/PortalShell';
import { WakaLoader } from '@/components/WakaLoader';
import { useI18n } from '@/lib/i18n';
import { CreateUserModal } from '@/components/admin/CreateUserModal';
import { EditUserModal } from '@/components/admin/EditUserModal';
import { AuditLogItem, AuditLogsPanel } from '@/components/admin/AuditLogsPanel';
import {
  AcademicsPanel,
  DepartmentItem,
  EnrollmentItem,
} from '@/components/admin/AcademicsPanel';
import { ClassRow, SchedulingPanel } from '@/components/admin/SchedulingPanel';
import { AdminRecordingRow, RecordingsPanel } from '@/components/admin/RecordingsPanel';
import { AdminMaterialRow, MaterialsPanel } from '@/components/admin/MaterialsPanel';

interface AdminUserRow {
  id: string;
  email: string;
  fullName: string;
  status: UserStatus;
  lastLogin: string | null;
  createdAt: string;
  roles: RoleName[];
  activeSessions: number;
}

interface RegistrationApplicationItem {
  id: string;
  fullName: string;
  telegramPhone: string;
  email: string | null;
  gender: string;
  address: string;
  previousEducation: string;
  desiredSubject: string;
  learningMethod: string;
  paymentAbility: string;
  scholarshipReason: string | null;
  receiptData: string | null;
  status: string;
  createdAt: string;
}

interface AdminTuitionReceipt {
  id: string;
  studentId: string;
  studentName: string | null;
  studentEmail: string | null;
  billingMonth: string;
  amountLabel: string;
  receiptData: string;
  note: string | null;
  status: string;
  createdAt: string;
}

export default function AdminPortalPage() {
  const { locale, t } = useI18n();
  const router = useRouter();
  const [me, setMe] = useState<AuthUser | null>(null);
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);
  const [departments, setDepartments] = useState<DepartmentItem[]>([]);
  const [enrollments, setEnrollments] = useState<EnrollmentItem[]>([]);
  const [classes, setClasses] = useState<ClassRow[]>([]);
  const [recordings, setRecordings] = useState<AdminRecordingRow[]>([]);
  const [materials, setMaterials] = useState<AdminMaterialRow[]>([]);
  const [applications, setApplications] = useState<RegistrationApplicationItem[]>([]);
  const [tuitionReceipts, setTuitionReceipts] = useState<AdminTuitionReceipt[]>([]);
  const [activeTab, setActiveTab] = useState<
    'users' | 'applications' | 'tuition' | 'academics' | 'scheduling' | 'recordings' | 'materials' | 'audit'
  >('users');
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingUser, setEditingUser] = useState<AdminUserRow | null>(null);
  const [openMenuUserId, setOpenMenuUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!openMenuUserId) return;
    function closeMenu(e: MouseEvent) {
      const target = e.target as HTMLElement | null;
      if (!target?.closest('[data-user-menu]')) {
        setOpenMenuUserId(null);
      }
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpenMenuUserId(null);
    }
    document.addEventListener('mousedown', closeMenu);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', closeMenu);
      document.removeEventListener('keydown', handleKey);
    };
  }, [openMenuUserId]);

  const loadData = useCallback(async () => {
    try {
      const currentUser = await apiFetch<AuthUser>('/auth/me');
      const isAdmin =
        currentUser.roles.includes(RoleName.SUPER_ADMIN) ||
        currentUser.roles.includes(RoleName.SCHOOL_ADMIN);

      if (!isAdmin) {
        router.push('/login');
        return;
      }

      setMe(currentUser);

      const params = new URLSearchParams();
      if (roleFilter) params.set('role', roleFilter);
      if (statusFilter) params.set('status', statusFilter);
      if (search.trim()) params.set('search', search.trim());

      const [userList, logs, deptList, enrollmentList, classList, recList, matList, appList, tuitionList] =
        await Promise.all([
          apiFetch<AdminUserRow[]>(`/users?${params.toString()}`),
          apiFetch<AuditLogItem[]>('/audit-logs?limit=50'),
          apiFetch<DepartmentItem[]>('/departments'),
          apiFetch<EnrollmentItem[]>('/enrollments'),
          apiFetch<ClassRow[]>('/classes'),
          apiFetch<AdminRecordingRow[]>('/recordings'),
          apiFetch<AdminMaterialRow[]>('/materials'),
          apiFetch<RegistrationApplicationItem[]>('/applications').catch(() => []),
          apiFetch<AdminTuitionReceipt[]>('/tuition').catch(() => []),
        ]);

      setUsers(userList);
      setAuditLogs(logs);
      setDepartments(deptList);
      setEnrollments(enrollmentList);
      setClasses(classList);
      setRecordings(recList);
      setMaterials(matList);
      setApplications(appList);
      setTuitionReceipts(tuitionList);
    } catch (err) {
      if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
        router.push('/login');
        return;
      }
      setFeedback(err instanceof Error ? err.message : 'Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  }, [router, roleFilter, statusFilter, search]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const stats = useMemo(() => {
    return {
      total: users.length,
      active: users.filter((u) => u.status === UserStatus.ACTIVE).length,
      suspended: users.filter((u) => u.status === UserStatus.SUSPENDED).length,
      teachers: users.filter((u) => u.roles.includes(RoleName.TEACHER)).length,
      students: users.filter((u) => u.roles.includes(RoleName.STUDENT)).length,
    };
  }, [users]);

  async function handleToggleStatus(user: AdminUserRow) {
    const nextStatus =
      user.status === UserStatus.ACTIVE ? UserStatus.SUSPENDED : UserStatus.ACTIVE;

    try {
      await apiFetch(`/users/${user.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      setFeedback(
        `${user.fullName} is now ${nextStatus}${nextStatus === UserStatus.SUSPENDED ? ' (all active sessions revoked)' : ''}.`,
      );
      await loadData();
    } catch (err) {
      setFeedback(err instanceof ApiError ? err.message : 'Failed to update status');
    }
  }

  async function handleRevokeSessions(user: AdminUserRow) {
    try {
      const res = await apiFetch<{ revokedCount: number }>(`/auth/revoke/${user.id}`, {
        method: 'POST',
      });
      setFeedback(`Revoked ${res.revokedCount} active session(s) for ${user.fullName}.`);
      await loadData();
    } catch (err) {
      setFeedback(err instanceof ApiError ? err.message : 'Failed to revoke sessions');
    }
  }

  async function handleLogout() {
    try {
      await apiFetch('/auth/logout', { method: 'POST' });
    } catch {
      // Session may already be expired or revoked; still redirect to login
    } finally {
      router.push('/login');
    }
  }

  if (loading || !me) {
    return <WakaLoader skeleton label={t.admin.loading} />;
  }

  const isSuperAdmin = me.roles.includes(RoleName.SUPER_ADMIN);

  return (
    <>
      <PortalShell
        subtitle={t.admin.subtitlePrefix}
        user={me}
        activeTab={activeTab}
        onSelectTab={(id) => setActiveTab(id as typeof activeTab)}
        navItems={[
          { id: 'users', label: t.admin.tabs.users, icon: Users },
          {
            id: 'applications',
            label: locale === 'am' ? 'የተማሪ ማመልከቻዎች' : 'Applications',
            icon: ClipboardList,
          },
          {
            id: 'tuition',
            label: locale === 'am' ? 'የክፍያ ደረሰኞች' : 'Tuition Receipts',
            icon: CreditCard,
          },
          { id: 'academics', label: t.admin.tabs.academics, icon: GraduationCap },
          { id: 'scheduling', label: t.admin.tabs.scheduling, icon: CalendarClock },
          { id: 'recordings', label: t.admin.tabs.recordings, icon: Video },
          { id: 'materials', label: t.admin.tabs.materials, icon: FileText },
          { id: 'audit', label: t.admin.tabs.audit, icon: ShieldCheck },
        ]}
        headerAction={
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="rounded-xl bg-[#244C3A] px-4 py-2 text-xs font-semibold text-[#FAF8F2] transition hover:bg-[#1B3B2D]"
          >
            {t.admin.registerUser}
          </button>
        }
      >
        {feedback && (
          <div className="flex items-center justify-between rounded-2xl border border-[#B89552]/40 bg-[#F3ECDC] px-5 py-3.5 text-sm text-[#292D29]">
            <span>{feedback}</span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="text-xs font-semibold text-[#244C3A] hover:underline"
            >
              {t.common.dismiss}
            </button>
          </div>
        )}

        {/* Stats */}
        <section className="grid grid-cols-2 gap-4 sm:grid-cols-5">
          {[
            {
              label: t.admin.stats.totalUsers,
              value: stats.total,
              icon: Users,
              active: activeTab === 'users' && !roleFilter && !statusFilter,
              onClick: () => {
                setActiveTab('users');
                setRoleFilter('');
                setStatusFilter('');
              },
            },
            {
              label: t.admin.stats.active,
              value: stats.active,
              icon: UserCheck,
              active: activeTab === 'users' && statusFilter === 'ACTIVE' && !roleFilter,
              onClick: () => {
                setActiveTab('users');
                setRoleFilter('');
                setStatusFilter('ACTIVE');
              },
            },
            {
              label: t.admin.stats.suspended,
              value: stats.suspended,
              icon: UserX,
              active: activeTab === 'users' && statusFilter === 'SUSPENDED' && !roleFilter,
              onClick: () => {
                setActiveTab('users');
                setRoleFilter('');
                setStatusFilter('SUSPENDED');
              },
            },
            {
              label: t.admin.stats.teachers,
              value: stats.teachers,
              icon: BookOpen,
              active: activeTab === 'users' && roleFilter === 'TEACHER' && !statusFilter,
              onClick: () => {
                setActiveTab('users');
                setRoleFilter('TEACHER');
                setStatusFilter('');
              },
            },
            {
              label: t.admin.stats.students,
              value: stats.students,
              icon: GraduationCap,
              active: activeTab === 'users' && roleFilter === 'STUDENT' && !statusFilter,
              onClick: () => {
                setActiveTab('users');
                setRoleFilter('STUDENT');
                setStatusFilter('');
              },
            },
          ].map((stat) => {
            const Icon = stat.icon;
            return (
              <button
                key={stat.label}
                type="button"
                onClick={stat.onClick}
                className={`waka-manuscript-card group cursor-pointer touch-manipulation rounded-2xl p-4 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-[#B89552]/70 hover:bg-white/85 hover:shadow-lg active:scale-[0.98] sm:p-5 ${
                  stat.active ? 'ring-2 ring-[#244C3A]/35 border-[#244C3A]/40' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium uppercase tracking-wider text-[#626862]">
                    {stat.label}
                  </span>
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#244C3A]/8 text-[#244C3A] transition-colors group-hover:bg-[#244C3A] group-hover:text-[#FAF8F2]">
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                </div>
                <div className="mt-2 flex items-end justify-between">
                  <div className="font-serif-waka text-3xl font-semibold text-[#244C3A]">
                    {stat.value}
                  </div>
                  <ArrowUpRight className="h-4 w-4 text-[#B89552] opacity-60 transition-all duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100 sm:opacity-0" />
                </div>
              </button>
            );
          })}
        </section>

        {activeTab === 'users' && (
          <section className="space-y-5">
            <div className="flex flex-wrap gap-3">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.admin.users.searchPlaceholder}
                className="w-64 rounded-xl border border-[#E5DFD0] bg-white px-3.5 py-2 text-sm focus:border-[#244C3A] focus:outline-none"
              />
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="rounded-xl border border-[#E5DFD0] bg-white px-3.5 py-2 text-sm focus:border-[#244C3A] focus:outline-none"
              >
                <option value="">{t.admin.users.allRoles}</option>
                <option value="SUPER_ADMIN">Super Admin</option>
                <option value="SCHOOL_ADMIN">School Admin</option>
                <option value="TEACHER">Teacher</option>
                <option value="STUDENT">Student</option>
              </select>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-xl border border-[#E5DFD0] bg-white px-3.5 py-2 text-sm focus:border-[#244C3A] focus:outline-none"
              >
                <option value="">{t.admin.users.allStatuses}</option>
                <option value="ACTIVE">Active</option>
                <option value="SUSPENDED">Suspended</option>
                <option value="INACTIVE">Inactive</option>
              </select>
            </div>

            {/* Mobile User Cards */}
            <div className="space-y-3 md:hidden">
              {users.length === 0 ? (
                <div className="waka-manuscript-card rounded-2xl px-5 py-10 text-center text-sm text-[#626862]">
                  {t.admin.users.empty}
                </div>
              ) : (
                users.map((user) => {
                  const menuOpen = openMenuUserId === user.id;
                  return (
                    <div
                      key={user.id}
                      className={`waka-manuscript-card relative rounded-2xl p-4 ${
                        menuOpen ? 'z-30' : 'z-0'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="truncate font-medium text-[#292D29]">{user.fullName}</div>
                          <div className="truncate text-xs text-[#626862]">{user.email}</div>
                        </div>

                        <div data-user-menu className="relative shrink-0">
                          <button
                            type="button"
                            onClick={() => setOpenMenuUserId(menuOpen ? null : user.id)}
                            aria-expanded={menuOpen}
                            aria-label={`${t.common.actions} for ${user.fullName}`}
                            className="flex h-10 w-10 cursor-pointer touch-manipulation items-center justify-center rounded-xl border border-[#E5DFD0] bg-white text-[#292D29] shadow-xs transition hover:border-[#B89552] active:scale-95"
                          >
                            <MoreVertical className="h-4 w-4" />
                          </button>

                          {menuOpen && (
                            <div className="absolute right-0 z-40 mt-1.5 w-52 rounded-xl border border-[#E5DFD0] bg-white p-1.5 shadow-2xl">
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuUserId(null);
                                  setEditingUser(user);
                                }}
                                className="flex w-full touch-manipulation items-center gap-2.5 rounded-lg px-3.5 py-2.5 text-left text-sm font-medium text-[#292D29] hover:bg-[#FAF8F2] active:bg-[#F3ECDC]"
                              >
                                <Pencil className="h-4 w-4 text-[#244C3A]" />
                                <span>{t.common.edit}</span>
                              </button>
                              <button
                                type="button"
                                disabled={user.activeSessions === 0}
                                onClick={() => {
                                  setOpenMenuUserId(null);
                                  handleRevokeSessions(user);
                                }}
                                className="flex w-full touch-manipulation items-center gap-2.5 rounded-lg px-3.5 py-2.5 text-left text-sm font-medium text-[#292D29] hover:bg-[#FAF8F2] active:bg-[#F3ECDC] disabled:opacity-40"
                              >
                                <ShieldOff className="h-4 w-4 text-[#B89552]" />
                                <span>{t.admin.users.revokeSessions}</span>
                              </button>
                              <button
                                type="button"
                                disabled={user.id === me?.id}
                                onClick={() => {
                                  setOpenMenuUserId(null);
                                  handleToggleStatus(user);
                                }}
                                className={`flex w-full touch-manipulation items-center gap-2.5 rounded-lg px-3.5 py-2.5 text-left text-sm font-semibold disabled:opacity-40 ${
                                  user.status === UserStatus.ACTIVE
                                    ? 'text-red-700 hover:bg-red-50'
                                    : 'text-[#244C3A] hover:bg-[#244C3A]/10'
                                }`}
                              >
                                {user.status === UserStatus.ACTIVE ? (
                                  <UserX className="h-4 w-4" />
                                ) : (
                                  <UserCheck className="h-4 w-4" />
                                )}
                                <span>
                                  {user.status === UserStatus.ACTIVE
                                    ? t.admin.users.suspend
                                    : t.admin.users.activate}
                                </span>
                              </button>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center gap-1.5">
                        {user.roles.map((role) => (
                          <span
                            key={role}
                            className="rounded-lg bg-[#F3ECDC] px-2 py-0.5 text-[11px] font-medium text-[#244C3A]"
                          >
                            {role}
                          </span>
                        ))}
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                            user.status === UserStatus.ACTIVE
                              ? 'bg-[#244C3A]/10 text-[#244C3A]'
                              : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {user.status}
                        </span>
                      </div>

                      <div className="mt-2.5 flex items-center justify-between border-t border-[#E5DFD0]/60 pt-2 text-[11px] text-[#626862]">
                        <span>
                          {t.admin.users.colSessions}: {user.activeSessions}
                        </span>
                        <span>
                          {user.lastLogin ? new Date(user.lastLogin).toLocaleDateString() : t.common.never}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Desktop User Table */}
            <div className="waka-manuscript-card hidden rounded-2xl md:block">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E5DFD0] bg-[#F4EFE3]/60 text-xs font-semibold uppercase tracking-wider text-[#626862]">
                  <tr>
                    <th className="px-5 py-3.5">{t.admin.users.colUser}</th>
                    <th className="px-5 py-3.5">{t.admin.users.colRoles}</th>
                    <th className="px-5 py-3.5">{t.admin.users.colStatus}</th>
                    <th className="px-5 py-3.5">{t.admin.users.colSessions}</th>
                    <th className="px-5 py-3.5">{t.admin.users.colLastLogin}</th>
                    <th className="px-5 py-3.5 text-right">{t.common.actions}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5DFD0]/70">
                  {users.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-10 text-center text-[#626862]">
                        {t.admin.users.empty}
                      </td>
                    </tr>
                  ) : (
                    users.map((user) => {
                      const menuOpen = openMenuUserId === user.id;
                      return (
                        <tr key={user.id} className="hover:bg-[#FAF8F2]/60">
                          <td className="px-5 py-3.5">
                            <div className="font-medium text-[#292D29]">{user.fullName}</div>
                            <div className="text-xs text-[#626862]">{user.email}</div>
                          </td>
                          <td className="px-5 py-3.5">
                            <div className="flex flex-wrap gap-1.5">
                              {user.roles.map((role) => (
                                <span
                                  key={role}
                                  className="rounded-lg bg-[#F3ECDC] px-2.5 py-0.5 text-xs font-medium text-[#244C3A]"
                                >
                                  {role}
                                </span>
                              ))}
                            </div>
                          </td>
                          <td className="px-5 py-3.5">
                            <span
                              className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                user.status === UserStatus.ACTIVE
                                  ? 'bg-[#244C3A]/10 text-[#244C3A]'
                                  : 'bg-red-100 text-red-800'
                              }`}
                            >
                              {user.status}
                            </span>
                          </td>
                          <td className="px-5 py-3.5 text-[#292D29]">{user.activeSessions}</td>
                          <td className="px-5 py-3.5 text-xs text-[#626862]">
                            {user.lastLogin ? new Date(user.lastLogin).toLocaleString() : t.common.never}
                          </td>
                          <td className="px-5 py-3.5 text-right">
                            <div data-user-menu className="relative inline-block text-left">
                              <button
                                type="button"
                                onClick={() => setOpenMenuUserId(menuOpen ? null : user.id)}
                                aria-expanded={menuOpen}
                                aria-label={`${t.common.actions} for ${user.fullName}`}
                                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#E5DFD0]/80 bg-white/70 text-[#292D29] transition hover:border-[#B89552] hover:bg-white"
                              >
                                <MoreVertical className="h-4 w-4" />
                              </button>

                              {menuOpen && (
                                <div className="absolute right-0 z-40 mt-1.5 w-48 rounded-xl border border-[#E5DFD0] bg-white p-1.5 shadow-2xl">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setOpenMenuUserId(null);
                                      setEditingUser(user);
                                    }}
                                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-[#292D29] hover:bg-[#FAF8F2]"
                                  >
                                    <Pencil className="h-3.5 w-3.5 text-[#244C3A]" />
                                    <span>{t.common.edit}</span>
                                  </button>
                                  <button
                                    type="button"
                                    disabled={user.activeSessions === 0}
                                    onClick={() => {
                                      setOpenMenuUserId(null);
                                      handleRevokeSessions(user);
                                    }}
                                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-[#292D29] hover:bg-[#FAF8F2] disabled:opacity-40"
                                  >
                                    <ShieldOff className="h-3.5 w-3.5 text-[#B89552]" />
                                    <span>{t.admin.users.revokeSessions}</span>
                                  </button>
                                  <button
                                    type="button"
                                    disabled={user.id === me?.id}
                                    onClick={() => {
                                      setOpenMenuUserId(null);
                                      handleToggleStatus(user);
                                    }}
                                    className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold disabled:opacity-40 ${
                                      user.status === UserStatus.ACTIVE
                                        ? 'text-red-700 hover:bg-red-50'
                                        : 'text-[#244C3A] hover:bg-[#244C3A]/10'
                                    }`}
                                  >
                                    {user.status === UserStatus.ACTIVE ? (
                                      <UserX className="h-3.5 w-3.5" />
                                    ) : (
                                      <UserCheck className="h-3.5 w-3.5" />
                                    )}
                                    <span>
                                      {user.status === UserStatus.ACTIVE
                                        ? t.admin.users.suspend
                                        : t.admin.users.activate}
                                    </span>
                                  </button>
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {activeTab === 'academics' && (
          <AcademicsPanel
            departments={departments}
            enrollments={enrollments}
            users={users}
            onRefresh={loadData}
            onFeedback={setFeedback}
          />
        )}

        {activeTab === 'scheduling' && (
          <SchedulingPanel
            classes={classes}
            departments={departments}
            enrollments={enrollments}
            users={users}
            onRefresh={loadData}
            onFeedback={setFeedback}
          />
        )}

        {activeTab === 'recordings' && (
          <RecordingsPanel
            recordings={recordings}
            onRefresh={loadData}
            onFeedback={setFeedback}
          />
        )}

        {activeTab === 'materials' && (
          <MaterialsPanel
            materials={materials}
            departments={departments}
            onRefresh={loadData}
            onFeedback={setFeedback}
          />
        )}

        {activeTab === 'audit' && <AuditLogsPanel logs={auditLogs} />}

        {activeTab === 'applications' && (
          <section className="space-y-4">
            {applications.length === 0 ? (
              <div className="waka-manuscript-card rounded-2xl px-5 py-10 text-center text-sm text-[#626862]">
                {locale === 'am' ? 'እስካሁን የቀረበ ማመልከቻ የለም።' : 'No student applications submitted yet.'}
              </div>
            ) : (
              applications.map((app) => (
                <div key={app.id} className="waka-manuscript-card rounded-2xl p-5">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-serif-waka text-lg font-semibold text-[#292D29]">
                          {app.fullName}
                        </h3>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            app.status === 'APPROVED'
                              ? 'bg-[#244C3A]/10 text-[#244C3A]'
                              : app.status === 'REJECTED'
                                ? 'bg-red-100 text-red-800'
                                : 'bg-[#F3ECDC] text-[#244C3A]'
                          }`}
                        >
                          {app.status}
                        </span>
                      </div>
                      <div className="text-xs text-[#626862]">
                        Telegram: <strong className="text-[#292D29]">{app.telegramPhone}</strong>
                        {app.email ? ` · ${app.email}` : ''} · {app.gender} · {app.address}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {app.status !== 'APPROVED' && (
                        <button
                          type="button"
                          onClick={async () => {
                            await apiFetch(`/applications/${app.id}/status`, {
                              method: 'PATCH',
                              body: JSON.stringify({ status: 'APPROVED' }),
                            });
                            await loadData();
                          }}
                          className="rounded-xl bg-[#244C3A] px-3.5 py-1.5 text-xs font-semibold text-[#FAF8F2] hover:bg-[#1B3B2D]"
                        >
                          {locale === 'am' ? 'አጽድቅ' : 'Approve'}
                        </button>
                      )}
                      {app.status !== 'REJECTED' && (
                        <button
                          type="button"
                          onClick={async () => {
                            await apiFetch(`/applications/${app.id}/status`, {
                              method: 'PATCH',
                              body: JSON.stringify({ status: 'REJECTED' }),
                            });
                            await loadData();
                          }}
                          className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                        >
                          {locale === 'am' ? 'ውድቅ አድርግ' : 'Reject'}
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="mt-3 grid gap-2 border-t border-[#E5DFD0]/70 pt-3 text-xs text-[#292D29] sm:grid-cols-2">
                    <div>
                      <span className="text-[#626862]">
                        {locale === 'am' ? 'ቀዳሚ ትምህርት፦ ' : 'Prior Abnet Education: '}
                      </span>
                      {app.previousEducation}
                    </div>
                    <div>
                      <span className="text-[#626862]">
                        {locale === 'am' ? 'የሚፈለግ ትምህርት፦ ' : 'Desired Subject: '}
                      </span>
                      {app.desiredSubject}
                    </div>
                    <div>
                      <span className="text-[#626862]">
                        {locale === 'am' ? 'የትምህርት መንገድ፦ ' : 'Learning Method: '}
                      </span>
                      {app.learningMethod}
                    </div>
                    <div>
                      <span className="text-[#626862]">
                        {locale === 'am' ? 'ወርኃዊ ክፍያ፦ ' : 'Monthly Payment: '}
                      </span>
                      {app.paymentAbility}
                    </div>
                  </div>

                  {app.scholarshipReason && (
                    <div className="mt-3 rounded-xl border border-[#B89552]/40 bg-[#F3ECDC]/60 p-3 text-xs text-[#292D29]">
                      <div className="font-semibold text-[#244C3A]">
                        {locale === 'am'
                          ? 'የነፃ ትምህርት ማረጋገጫ ምክንያት'
                          : 'Scholarship Verification Note'}
                      </div>
                      <p className="mt-1 whitespace-pre-wrap">{app.scholarshipReason}</p>
                    </div>
                  )}

                  {app.receiptData && (
                    <div className="mt-3 border-t border-[#E5DFD0]/70 pt-3">
                      <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#626862]">
                        {locale === 'am' ? 'የተጫነ የክፍያ ደረሰኝ' : 'Uploaded Payment Receipt'}
                      </div>
                      <a href={app.receiptData} target="_blank" rel="noreferrer" className="inline-block">
                        <img
                          src={app.receiptData}
                          alt={`Receipt for ${app.fullName}`}
                          className="h-28 w-auto rounded-xl border border-[#E5DFD0] object-cover shadow-xs transition hover:opacity-90"
                        />
                      </a>
                    </div>
                  )}
                </div>
              ))
            )}
          </section>
        )}
        {activeTab === 'tuition' && (
          <section className="space-y-4">
            {tuitionReceipts.length === 0 ? (
              <div className="waka-manuscript-card rounded-2xl px-5 py-10 text-center text-sm text-[#626862]">
                {locale === 'am' ? 'እስካሁን የተላከ የክፍያ ደረሰኝ የለም።' : 'No tuition receipts uploaded yet.'}
              </div>
            ) : (
              tuitionReceipts.map((r) => (
                <div key={r.id} className="waka-manuscript-card rounded-2xl p-5">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-serif-waka text-lg font-semibold text-[#292D29]">
                          {r.studentName || 'Student'}
                        </h3>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            r.status === 'VERIFIED'
                              ? 'bg-[#244C3A]/10 text-[#244C3A]'
                              : r.status === 'REJECTED'
                                ? 'bg-red-100 text-red-800'
                                : 'bg-[#F3ECDC] text-[#244C3A]'
                          }`}
                        >
                          {r.status}
                        </span>
                      </div>
                      <div className="text-xs text-[#626862]">
                        {r.studentEmail ? `${r.studentEmail} · ` : ''}
                        {r.billingMonth} · <strong className="text-[#244C3A]">{r.amountLabel}</strong>
                        {r.note ? ` · ${r.note}` : ''}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {r.status !== 'VERIFIED' && (
                        <button
                          type="button"
                          onClick={async () => {
                            await apiFetch(`/tuition/${r.id}/status`, {
                              method: 'PATCH',
                              body: JSON.stringify({ status: 'VERIFIED' }),
                            });
                            await loadData();
                          }}
                          className="rounded-xl bg-[#244C3A] px-3.5 py-1.5 text-xs font-semibold text-[#FAF8F2] hover:bg-[#1B3B2D]"
                        >
                          {locale === 'am' ? 'አረጋግጥ' : 'Verify'}
                        </button>
                      )}
                      {r.status !== 'REJECTED' && (
                        <button
                          type="button"
                          onClick={async () => {
                            await apiFetch(`/tuition/${r.id}/status`, {
                              method: 'PATCH',
                              body: JSON.stringify({ status: 'REJECTED' }),
                            });
                            await loadData();
                          }}
                          className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                        >
                          {locale === 'am' ? 'ውድቅ አድርግ' : 'Reject'}
                        </button>
                      )}
                    </div>
                  </div>

                  {r.receiptData && (
                    <div className="mt-3 border-t border-[#E5DFD0]/70 pt-3">
                      <a href={r.receiptData} target="_blank" rel="noreferrer" className="inline-block">
                        <img
                          src={r.receiptData}
                          alt={`Tuition receipt for ${r.studentName || 'student'}`}
                          className="h-32 w-auto rounded-xl border border-[#E5DFD0] object-cover shadow-xs transition hover:opacity-90"
                        />
                      </a>
                    </div>
                  )}
                </div>
              ))
            )}
          </section>
        )}
      </PortalShell>

      {showCreateModal && (
        <CreateUserModal
          isSuperAdmin={isSuperAdmin}
          onClose={() => setShowCreateModal(false)}
          onCreated={loadData}
        />
      )}

      {editingUser && (
        <EditUserModal
          user={editingUser}
          isSuperAdmin={isSuperAdmin}
          onClose={() => setEditingUser(null)}
          onUpdated={loadData}
        />
      )}
    </>
  );
}
