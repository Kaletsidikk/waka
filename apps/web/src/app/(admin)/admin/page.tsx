'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowUpRight,
  BookOpen,
  CalendarClock,
  FileText,
  GraduationCap,
  ShieldCheck,
  UserCheck,
  Users,
  UserX,
  Video,
} from 'lucide-react';
import { AuthUser, RoleName, UserStatus } from '@eotc/shared-types';
import { apiFetch, ApiError } from '@/lib/api';
import { PortalShell } from '@/components/PortalShell';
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

export default function AdminPortalPage() {
  const { t } = useI18n();
  const router = useRouter();
  const [me, setMe] = useState<AuthUser | null>(null);
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);
  const [departments, setDepartments] = useState<DepartmentItem[]>([]);
  const [enrollments, setEnrollments] = useState<EnrollmentItem[]>([]);
  const [classes, setClasses] = useState<ClassRow[]>([]);
  const [recordings, setRecordings] = useState<AdminRecordingRow[]>([]);
  const [materials, setMaterials] = useState<AdminMaterialRow[]>([]);
  const [activeTab, setActiveTab] = useState<
    'users' | 'academics' | 'scheduling' | 'recordings' | 'materials' | 'audit'
  >('users');
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingUser, setEditingUser] = useState<AdminUserRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);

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

      const [userList, logs, deptList, enrollmentList, classList, recList, matList] =
        await Promise.all([
          apiFetch<AdminUserRow[]>(`/users?${params.toString()}`),
          apiFetch<AuditLogItem[]>('/audit-logs?limit=50'),
          apiFetch<DepartmentItem[]>('/departments'),
          apiFetch<EnrollmentItem[]>('/enrollments'),
          apiFetch<ClassRow[]>('/classes'),
          apiFetch<AdminRecordingRow[]>('/recordings'),
          apiFetch<AdminMaterialRow[]>('/materials'),
        ]);

      setUsers(userList);
      setAuditLogs(logs);
      setDepartments(deptList);
      setEnrollments(enrollmentList);
      setClasses(classList);
      setRecordings(recList);
      setMaterials(matList);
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
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#FAF8F2]">
        <p className="text-sm text-[#626862]">{t.admin.loading}</p>
      </main>
    );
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
                className={`waka-manuscript-card group cursor-pointer rounded-2xl p-5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-[#B89552]/70 hover:bg-white/85 hover:shadow-lg ${
                  stat.active ? 'ring-2 ring-[#244C3A]/35 border-[#244C3A]/40' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium uppercase tracking-wider text-[#626862]">
                    {stat.label}
                  </span>
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#244C3A]/8 text-[#244C3A] transition-colors group-hover:bg-[#244C3A] group-hover:text-[#FAF8F2]">
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                </div>
                <div className="mt-2 flex items-end justify-between">
                  <div className="font-serif-waka text-3xl font-semibold text-[#244C3A]">
                    {stat.value}
                  </div>
                  <ArrowUpRight className="h-4 w-4 text-[#B89552] opacity-0 transition-all duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100" />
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

            <div className="waka-manuscript-card overflow-hidden rounded-2xl">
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
                    users.map((user) => (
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
                        <td className="space-x-2 px-5 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => setEditingUser(user)}
                            className="rounded-lg border border-[#E5DFD0] px-2.5 py-1.5 text-xs font-medium text-[#292D29] hover:border-[#B89552]"
                          >
                            {t.common.edit}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRevokeSessions(user)}
                            disabled={user.activeSessions === 0}
                            className="rounded-lg border border-[#E5DFD0] px-2.5 py-1.5 text-xs font-medium text-[#292D29] hover:border-[#B89552] disabled:opacity-40"
                          >
                            {t.admin.users.revokeSessions}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(user)}
                            disabled={user.id === me?.id}
                            className={`rounded-lg px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-40 ${
                              user.status === UserStatus.ACTIVE
                                ? 'bg-red-700 hover:bg-red-800'
                                : 'bg-[#244C3A] hover:bg-[#1B3B2D]'
                            }`}
                          >
                            {user.status === UserStatus.ACTIVE
                              ? t.admin.users.suspend
                              : t.admin.users.activate}
                          </button>
                        </td>
                      </tr>
                    ))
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
