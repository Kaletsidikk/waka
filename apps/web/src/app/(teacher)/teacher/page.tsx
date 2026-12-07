'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowUpRight,
  CalendarClock,
  CalendarDays,
  FolderOpen,
  Users,
  Video,
} from 'lucide-react';
import { AuthUser, RoleName } from '@eotc/shared-types';
import { apiFetch, ApiError } from '@/lib/api';
import { PortalShell } from '@/components/PortalShell';
import { VideoPlayerModal } from '@/components/VideoPlayerModal';
import { useI18n } from '@/lib/i18n';

interface ClassItem {
  id: string;
  classType: string;
  scheduledAt: string;
  durationMinutes: number;
  status: string;
  subject: {
    id: string;
    name: string;
    department: { id: string; name: string };
  };
  participants: {
    role: string;
    user: { id: string; fullName: string; email: string };
  }[];
  session: {
    id: string;
    status: string;
    recording: {
      id: string;
      status: string;
      published: boolean;
    } | null;
  } | null;
}

interface TeacherDashboardData {
  departments: { id: string; name: string; description: string | null }[];
  students: {
    enrollmentId: string;
    enrolledAt: string;
    student: { id: string; fullName: string; email: string; status: string };
    subject: { id: string; name: string; department: { id: string; name: string } };
  }[];
  todayClasses: ClassItem[];
  upcomingClasses: ClassItem[];
  pastClasses: ClassItem[];
  recordings: {
    id: string;
    classId: string;
    subjectName: string;
    scheduledAt: string;
    status: string;
    durationSeconds: number | null;
    published: boolean;
  }[];
  materials: {
    id: string;
    title: string;
    mimeType: string;
    subject: { id: string; name: string };
  }[];
}

export default function TeacherPortalPage() {
  const { t } = useI18n();
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [data, setData] = useState<TeacherDashboardData | null>(null);
  const [tab, setTab] = useState<'lessons' | 'students' | 'resources'>('lessons');
  const [playing, setPlaying] = useState<{ id: string; title: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const me = await apiFetch<AuthUser>('/auth/me');
      if (!me.roles.includes(RoleName.TEACHER)) {
        router.push('/login');
        return;
      }
      setUser(me);
      const dashboard = await apiFetch<TeacherDashboardData>('/teacher/dashboard');
      setData(dashboard);
    } catch (err) {
      if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
        router.push('/login');
        return;
      }
      setError(err instanceof Error ? err.message : 'Failed to load teacher portal');
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading || !user || !data) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#FAF8F2]">
        <p className="text-sm text-[#626862]">{t.teacher.loading}</p>
      </main>
    );
  }

  return (
    <>
      <PortalShell
        subtitle={t.teacher.portalTitle}
        user={user}
        activeTab={tab}
        onSelectTab={(id) => setTab(id as typeof tab)}
        navItems={[
          { id: 'lessons', label: t.teacher.tabs.lessons, icon: CalendarDays },
          { id: 'students', label: t.teacher.tabs.students, icon: Users },
          { id: 'resources', label: t.teacher.tabs.resources, icon: FolderOpen },
        ]}
      >
        {error && (
          <div className="rounded-2xl border border-red-200 bg-red-50 px-5 py-3.5 text-sm text-red-800">
            {error}
          </div>
        )}

        <section className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {[
            {
              label: t.teacher.stats.assignedStudents,
              value: data.students.length,
              icon: Users,
              targetTab: 'students' as const,
            },
            {
              label: t.teacher.stats.todayLessons,
              value: data.todayClasses.length,
              icon: CalendarDays,
              targetTab: 'lessons' as const,
            },
            {
              label: t.teacher.stats.upcomingLessons,
              value: data.upcomingClasses.length,
              icon: CalendarClock,
              targetTab: 'lessons' as const,
            },
            {
              label: t.teacher.stats.recordings,
              value: data.recordings.length,
              icon: Video,
              targetTab: 'resources' as const,
            },
          ].map((stat) => {
            const Icon = stat.icon;
            return (
              <button
                key={stat.label}
                type="button"
                onClick={() => setTab(stat.targetTab)}
                className={`waka-manuscript-card group cursor-pointer touch-manipulation rounded-2xl p-4 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-[#B89552]/70 hover:bg-white/85 hover:shadow-lg active:scale-[0.98] sm:p-5 ${
                  tab === stat.targetTab ? 'ring-2 ring-[#244C3A]/30 border-[#244C3A]/40' : ''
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

        {data.departments.length > 0 && (
          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <span className="font-semibold uppercase tracking-wider text-[#626862]">
              {t.common.departments}:
            </span>
            {data.departments.map((d) => (
              <span
                key={d.id}
                className="rounded-full border border-[#B89552]/40 bg-[#F3ECDC] px-3.5 py-1 font-medium text-[#244C3A]"
              >
                {d.name}
              </span>
            ))}
          </div>
        )}

        {tab === 'lessons' && (
          <div className="space-y-6">
            <LessonGroup
              title={t.teacher.todayClasses}
              classes={data.todayClasses}
              emptyText={t.teacher.emptyToday}
              startLabel={t.teacher.startClassroom}
              rejoinLabel={t.teacher.rejoinClassroom}
              studentsLabel={t.common.students}
              canStart
            />
            <LessonGroup
              title={t.teacher.upcomingClasses}
              classes={data.upcomingClasses}
              emptyText={t.teacher.emptyUpcoming}
              startLabel={t.teacher.startClassroom}
              rejoinLabel={t.teacher.rejoinClassroom}
              studentsLabel={t.common.students}
              canStart
            />
            <LessonGroup
              title={t.teacher.pastClasses}
              classes={data.pastClasses}
              emptyText={t.teacher.emptyPast}
              startLabel={t.teacher.startClassroom}
              rejoinLabel={t.teacher.rejoinClassroom}
              studentsLabel={t.common.students}
            />
          </div>
        )}

        {tab === 'students' && (
          <div className="waka-manuscript-card overflow-hidden rounded-2xl">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E5DFD0] bg-[#F4EFE3]/60 text-xs font-semibold uppercase tracking-wider text-[#626862]">
                <tr>
                  <th className="px-5 py-3.5">{t.common.student}</th>
                  <th className="px-5 py-3.5">{t.common.subject}</th>
                  <th className="px-5 py-3.5">{t.common.department}</th>
                  <th className="px-5 py-3.5">{t.common.enrolled}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5DFD0]/70">
                {data.students.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-5 py-10 text-center text-[#626862]">
                      {t.teacher.noStudents}
                    </td>
                  </tr>
                ) : (
                  data.students.map((row) => (
                    <tr key={row.enrollmentId} className="hover:bg-[#FAF8F2]/60">
                      <td className="px-5 py-3.5">
                        <div className="font-medium text-[#292D29]">{row.student.fullName}</div>
                        <div className="text-xs text-[#626862]">{row.student.email}</div>
                      </td>
                      <td className="px-5 py-3.5 text-[#292D29]">{row.subject.name}</td>
                      <td className="px-5 py-3.5 text-[#626862]">{row.subject.department.name}</td>
                      <td className="px-5 py-3.5 text-xs text-[#626862]">
                        {new Date(row.enrolledAt).toLocaleDateString()}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'resources' && (
          <div className="grid gap-6 md:grid-cols-2">
            <div className="waka-manuscript-card rounded-2xl p-6">
              <h3 className="font-serif-waka text-lg font-semibold text-[#292D29]">
                {t.teacher.classRecordings}
              </h3>
              <ul className="mt-4 divide-y divide-[#E5DFD0]/70 text-sm">
                {data.recordings.length === 0 ? (
                  <li className="py-4 text-[#626862]">{t.teacher.noRecordings}</li>
                ) : (
                  data.recordings.map((rec) => (
                    <li key={rec.id} className="flex items-center justify-between py-3">
                      <div>
                        <div className="font-medium text-[#292D29]">{rec.subjectName}</div>
                        <div className="text-xs text-[#626862]">
                          {new Date(rec.scheduledAt).toLocaleString()} · {rec.status}
                        </div>
                      </div>
                      {rec.published ? (
                        <button
                          type="button"
                          onClick={() =>
                            setPlaying({
                              id: rec.id,
                              title: `${rec.subjectName} — ${new Date(rec.scheduledAt).toLocaleDateString()}`,
                            })
                          }
                          className="rounded-lg bg-[#244C3A] px-3 py-1.5 text-xs font-semibold text-[#FAF8F2] hover:bg-[#1B3B2D]"
                        >
                          {t.common.play}
                        </button>
                      ) : (
                        <span className="rounded-lg bg-[#F3ECDC] px-2.5 py-1 text-xs text-[#626862]">
                          {rec.status}
                        </span>
                      )}
                    </li>
                  ))
                )}
              </ul>
            </div>

            <div className="waka-manuscript-card rounded-2xl p-6">
              <h3 className="font-serif-waka text-lg font-semibold text-[#292D29]">
                {t.teacher.schoolMaterials}
              </h3>
              <ul className="mt-4 divide-y divide-[#E5DFD0]/70 text-sm">
                {data.materials.length === 0 ? (
                  <li className="py-4 text-[#626862]">{t.teacher.noMaterials}</li>
                ) : (
                  data.materials.map((mat) => (
                    <li key={mat.id} className="flex items-center justify-between py-3">
                      <div>
                        <div className="font-medium text-[#292D29]">{mat.title}</div>
                        <div className="text-xs text-[#626862]">
                          {mat.subject.name} · {mat.mimeType}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          const { url } = await apiFetch<{ url: string }>(
                            `/materials/${mat.id}/download-url`,
                          );
                          window.open(url, '_blank', 'noopener,noreferrer');
                        }}
                        className="rounded-lg border border-[#E5DFD0] px-3 py-1.5 text-xs font-medium text-[#292D29] hover:border-[#B89552]"
                      >
                        {t.common.open}
                      </button>
                    </li>
                  ))
                )}
              </ul>
            </div>
          </div>
        )}
      </PortalShell>

      {playing && (
        <VideoPlayerModal
          recordingId={playing.id}
          title={playing.title}
          onClose={() => setPlaying(null)}
        />
      )}
    </>
  );
}

function LessonGroup({
  title,
  classes,
  emptyText,
  startLabel,
  rejoinLabel,
  studentsLabel,
  canStart,
}: {
  title: string;
  classes: ClassItem[];
  emptyText: string;
  startLabel: string;
  rejoinLabel: string;
  studentsLabel: string;
  canStart?: boolean;
}) {
  return (
    <section className="waka-manuscript-card rounded-2xl p-6">
      <h2 className="font-serif-waka text-lg font-semibold text-[#292D29]">{title}</h2>
      {classes.length === 0 ? (
        <p className="mt-2 text-sm text-[#626862]">{emptyText}</p>
      ) : (
        <div className="mt-4 divide-y divide-[#E5DFD0]/70">
          {classes.map((cls) => (
            <div key={cls.id} className="flex flex-wrap items-center justify-between gap-4 py-3.5">
              <div>
                <div className="font-medium text-[#292D29]">
                  {cls.subject.name}{' '}
                  <span className="text-xs font-normal text-[#626862]">
                    ({cls.subject.department.name} · {cls.classType})
                  </span>
                </div>
                <div className="mt-0.5 text-xs text-[#626862]">
                  {new Date(cls.scheduledAt).toLocaleString()} · {cls.durationMinutes} min ·{' '}
                  {studentsLabel}:{' '}
                  {cls.participants
                    .filter((p) => p.role === 'STUDENT')
                    .map((p) => p.user.fullName)
                    .join(', ') || '—'}
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="rounded-full bg-[#F3ECDC] px-3 py-0.5 text-xs font-medium text-[#244C3A]">
                  {cls.status}
                </span>
                {canStart && (cls.status === 'SCHEDULED' || cls.status === 'LIVE') && (
                  <a
                    href={`/classroom/${cls.id}`}
                    className="rounded-xl bg-[#244C3A] px-3.5 py-2 text-xs font-semibold text-[#FAF8F2] transition hover:bg-[#1B3B2D]"
                  >
                    {cls.status === 'LIVE' ? rejoinLabel : startLabel}
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
