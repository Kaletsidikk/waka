'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  Compass,
  CreditCard,
  FileText,
  History,
  PlayCircle,
  RefreshCw,
  Upload,
  X,
} from 'lucide-react';
import { io } from 'socket.io-client';
import { AuthUser, RoleName } from '@eotc/shared-types';
import { apiFetch, ApiError } from '@/lib/api';
import { compressReceiptImage } from '@/lib/imageUpload';
import { PortalShell } from '@/components/PortalShell';
import { WakaLoader } from '@/components/WakaLoader';
import { VideoPlayerModal } from '@/components/VideoPlayerModal';
import { translateDepartment, useI18n } from '@/lib/i18n';

interface StudentClassItem {
  id: string;
  classType: string;
  scheduledAt: string;
  durationMinutes: number;
  status: string;
  subject: { id: string; name: string; department: { id: string; name: string } };
  teacher: { id: string; fullName: string };
}

interface StudentDashboardData {
  enrollments: {
    id: string;
    enrolledAt: string;
    subject: { id: string; name: string; department: { id: string; name: string } };
    teacher: { id: string; fullName: string; email: string };
  }[];
  upcomingClasses: StudentClassItem[];
  pastClasses: StudentClassItem[];
  recordings: {
    id: string;
    classId: string;
    subjectName: string;
    teacherName: string;
    scheduledAt: string;
    durationSeconds: number | null;
  }[];
  materials: {
    id: string;
    title: string;
    mimeType: string;
    subject: { id: string; name: string };
  }[];
}

interface CatalogData {
  departments: {
    id: string;
    name: string;
    description: string | null;
    subjects: { id: string; name: string; description: string | null; alreadyEnrolled: boolean }[];
    teachers: { id: string; fullName: string; email: string }[];
  }[];
  allTeachers: { id: string; fullName: string; email: string }[];
}

interface StudentTuitionReceipt {
  id: string;
  billingMonth: string;
  amountLabel: string;
  receiptData: string;
  note: string | null;
  status: string;
  createdAt: string;
}

export default function StudentPortalPage() {
  const { t, locale } = useI18n();
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [data, setData] = useState<StudentDashboardData | null>(null);
  const [catalog, setCatalog] = useState<CatalogData | null>(null);
  const [tuitionReceipts, setTuitionReceipts] = useState<StudentTuitionReceipt[]>([]);
  const [tab, setTab] = useState<'timetable' | 'enroll' | 'recordings' | 'materials' | 'tuition'>(
    'timetable',
  );
  const [billingMonth, setBillingMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [amountLabel, setAmountLabel] = useState('1500 ETB');
  const [tuitionNote, setTuitionNote] = useState('');
  const [receiptData, setReceiptData] = useState<string | null>(null);
  const [receiptName, setReceiptName] = useState<string | null>(null);
  const [submittingTuition, setSubmittingTuition] = useState(false);
  const [selectedTeacherBySubject, setSelectedTeacherBySubject] = useState<Record<string, string>>(
    {},
  );
  const [enrollingSubjectId, setEnrollingSubjectId] = useState<string | null>(null);
  const [playing, setPlaying] = useState<{ id: string; title: string } | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      const me = await apiFetch<AuthUser>('/auth/me');
      if (!me.roles.includes(RoleName.STUDENT)) {
        router.push('/login');
        return;
      }
      setUser(me);
      const [dashboard, cat, myTuition] = await Promise.all([
        apiFetch<StudentDashboardData>('/student/dashboard'),
        apiFetch<CatalogData>('/student/catalog'),
        apiFetch<StudentTuitionReceipt[]>('/tuition/my').catch(() => []),
      ]);
      setData(dashboard);
      setCatalog(cat);
      setTuitionReceipts(myTuition);
    } catch (err) {
      if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
        router.push('/login');
        return;
      }
      setError(err instanceof Error ? err.message : 'Failed to load student portal');
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleRefresh() {
    setRefreshing(true);
    try {
      await load();
    } finally {
      setRefreshing(false);
    }
  }

  useEffect(() => {
    if (!data || data.upcomingClasses.length === 0) return;

    const apiBase = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api').replace(
      /\/api$/,
      '',
    );
    const socket = io(`${apiBase}/classrooms`, { withCredentials: true });
    for (const cls of data.upcomingClasses) {
      socket.emit('joinClassroomRoom', { classId: cls.id });
    }
    socket.on('classroom:started', () => {
      load();
    });
    socket.on('classroom:ended', () => {
      load();
    });

    return () => {
      socket.disconnect();
    };
  }, [data, load]);

  async function handleEnroll(subjectId: string, fallbackTeacherId?: string) {
    const teacherId = selectedTeacherBySubject[subjectId] || fallbackTeacherId;
    if (!teacherId) {
      setFeedback('Please select a teacher before enrolling.');
      return;
    }

    setEnrollingSubjectId(subjectId);
    setFeedback(null);
    try {
      await apiFetch('/student/enroll', {
        method: 'POST',
        body: JSON.stringify({ subjectId, teacherId }),
      });
      setFeedback(t.common.enrolled);
      await load();
      setTab('timetable');
    } catch (err) {
      setFeedback(err instanceof ApiError ? err.message : 'Failed to enroll');
    } finally {
      setEnrollingSubjectId(null);
    }
  }

  if (loading || !user || !data) {
    return <WakaLoader skeleton label={t.student.loading} />;
  }

  const nowMs = Date.now();

  return (
    <>
      <PortalShell
        subtitle={t.student.portalTitle}
        user={user}
        activeTab={tab}
        onSelectTab={(id) => setTab(id as typeof tab)}
        navItems={[
          { id: 'timetable', label: t.student.tabs.timetable, icon: CalendarDays },
          { id: 'enroll', label: t.student.tabs.enroll, icon: Compass },
          { id: 'recordings', label: t.student.tabs.recordings, icon: PlayCircle },
          { id: 'materials', label: t.student.tabs.materials, icon: FileText },
          { id: 'tuition', label: locale === 'am' ? 'ወርኃዊ ክፍያ' : 'Tuition', icon: CreditCard },
        ]}
      >
        {error && (
          <div className="rounded-2xl border border-red-200 bg-red-50 px-5 py-3.5 text-sm text-red-800">
            {error}
          </div>
        )}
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

        <section className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {[
            {
              label: t.student.stats.enrolledSubjects,
              value: data.enrollments.length,
              icon: BookOpen,
              targetTab: 'enroll' as const,
            },
            {
              label: t.student.stats.upcomingLessons,
              value: data.upcomingClasses.length,
              icon: CalendarDays,
              targetTab: 'timetable' as const,
            },
            {
              label: t.student.stats.pastLessons,
              value: data.pastClasses.length,
              icon: History,
              targetTab: 'timetable' as const,
            },
            {
              label: t.student.stats.availableRecordings,
              value: data.recordings.length,
              icon: PlayCircle,
              targetTab: 'recordings' as const,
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

        {tab === 'timetable' && (
          <div className="space-y-6">
            <section className="waka-manuscript-card rounded-2xl p-6">
              <div className="flex items-center justify-between">
                <h2 className="font-serif-waka text-lg font-semibold text-[#292D29]">
                  {t.student.upcomingTitle}
                </h2>
                <button
                  type="button"
                  onClick={handleRefresh}
                  disabled={refreshing}
                  className="inline-flex cursor-pointer touch-manipulation items-center gap-1.5 rounded-xl border border-[#E5DFD0] bg-white/75 px-3 py-1.5 text-xs font-medium text-[#292D29] transition hover:border-[#B89552] hover:bg-white disabled:opacity-60"
                >
                  <RefreshCw className={`h-3.5 w-3.5 text-[#244C3A] ${refreshing ? 'animate-spin' : ''}`} />
                  <span>{t.student.refreshStatus}</span>
                </button>
              </div>
              {data.upcomingClasses.length === 0 ? (
                <p className="mt-3 text-sm text-[#626862]">{t.student.noUpcoming}</p>
              ) : (
                <div className="mt-4 divide-y divide-[#E5DFD0]/70">
                  {data.upcomingClasses.map((cls) => {
                    const startMs = new Date(cls.scheduledAt).getTime();
                    const timeArrived = nowMs >= startMs - 15 * 60 * 1000;
                    return (
                      <div
                        key={cls.id}
                        className="flex flex-wrap items-center justify-between gap-4 py-3.5"
                      >
                        <div>
                          <div className="font-medium text-[#292D29]">
                            {cls.subject.name}{' '}
                            <span className="text-xs font-normal text-[#626862]">
                              ({translateDepartment(cls.subject.department.name, locale)})
                            </span>
                          </div>
                          <div className="mt-0.5 text-xs text-[#626862]">
                            {t.common.teacher}: {cls.teacher.fullName} ·{' '}
                            {new Date(cls.scheduledAt).toLocaleString()} · {cls.durationMinutes}{' '}
                            min
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {cls.status === 'LIVE' ? (
                            <a
                              href={`/classroom/${cls.id}`}
                              className="rounded-xl bg-[#244C3A] px-4 py-2 text-xs font-semibold text-[#FAF8F2] transition hover:bg-[#1B3B2D]"
                            >
                              {t.student.joinLive}
                            </a>
                          ) : timeArrived ? (
                            <span className="rounded-full border border-[#B89552]/40 bg-[#F3ECDC] px-3.5 py-1 text-xs font-medium text-[#292D29]">
                              {t.student.waitingTeacher}
                            </span>
                          ) : (
                            <span className="rounded-full bg-[#F3ECDC] px-3 py-1 text-xs font-medium text-[#244C3A]">
                              {cls.status}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            <section className="waka-manuscript-card rounded-2xl p-6">
              <h2 className="font-serif-waka text-lg font-semibold text-[#292D29]">
                {t.student.enrolledCoursesTitle}
              </h2>
              {data.enrollments.length === 0 ? (
                <p className="mt-3 text-sm text-[#626862]">{t.student.noCourses}</p>
              ) : (
                <div className="mt-4 divide-y divide-[#E5DFD0]/70 text-sm">
                  {data.enrollments.map((enr) => (
                    <div key={enr.id} className="flex items-center justify-between py-3">
                      <div>
                        <div className="font-medium text-[#292D29]">{enr.subject.name}</div>
                        <div className="text-xs text-[#626862]">
                          {translateDepartment(enr.subject.department.name, locale)} ·{' '}
                          {t.common.teacher}: {enr.teacher.fullName}
                        </div>
                      </div>
                      <span className="text-xs text-[#626862]">
                        {t.common.enrolled} {new Date(enr.enrolledAt).toLocaleDateString()}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {data.pastClasses.length > 0 && (
              <section className="waka-manuscript-card rounded-2xl p-6">
                <h2 className="font-serif-waka text-lg font-semibold text-[#292D29]">
                  {t.student.pastLessonsTitle}
                </h2>
                <div className="mt-4 divide-y divide-[#E5DFD0]/70">
                  {data.pastClasses.map((cls) => (
                    <div key={cls.id} className="flex items-center justify-between py-3 text-sm">
                      <div>
                        <div className="font-medium text-[#292D29]">{cls.subject.name}</div>
                        <div className="text-xs text-[#626862]">
                          {t.common.teacher}: {cls.teacher.fullName} ·{' '}
                          {new Date(cls.scheduledAt).toLocaleString()}
                        </div>
                      </div>
                      <span className="rounded-full bg-[#F3ECDC] px-3 py-0.5 text-xs font-medium text-[#626862]">
                        {cls.status}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}

        {tab === 'enroll' && catalog && (
          <div className="space-y-5">
            {catalog.departments.map((dept) => {
              const teacherChoices =
                dept.teachers.length > 0 ? dept.teachers : catalog.allTeachers;
              return (
                <section key={dept.id} className="waka-manuscript-card rounded-2xl p-6">
                  <h2 className="font-serif-waka text-lg font-semibold text-[#244C3A]">
                    {translateDepartment(dept.name, locale)}
                  </h2>

                  {dept.subjects.length === 0 ? (
                    <p className="mt-3 text-xs text-[#626862]">{t.student.noSubjectsInDept}</p>
                  ) : (
                    <div className="mt-4 divide-y divide-[#E5DFD0]/70">
                      {dept.subjects.map((subj) => {
                        const defaultTeacherId = teacherChoices[0]?.id || '';
                        const selectedTeacherId =
                          selectedTeacherBySubject[subj.id] ?? defaultTeacherId;
                        return (
                          <div
                            key={subj.id}
                            className="flex flex-wrap items-center justify-between gap-3 py-3.5"
                          >
                            <div>
                              <div className="font-medium text-[#292D29]">{subj.name}</div>
                            </div>

                            {subj.alreadyEnrolled ? (
                              <span className="rounded-full bg-[#244C3A]/10 px-3 py-1 text-xs font-semibold text-[#244C3A]">
                                {t.common.enrolled}
                              </span>
                            ) : teacherChoices.length === 0 ? (
                              <span className="text-xs text-[#626862]">
                                {t.student.noTeachersYet}
                              </span>
                            ) : (
                              <div className="flex items-center gap-2.5">
                                <select
                                  value={selectedTeacherId}
                                  onChange={(e) =>
                                    setSelectedTeacherBySubject((prev) => ({
                                      ...prev,
                                      [subj.id]: e.target.value,
                                    }))
                                  }
                                  className="rounded-xl border border-[#E5DFD0] bg-[#FAF8F2]/60 px-3 py-1.5 text-xs focus:border-[#244C3A] focus:outline-none"
                                >
                                  {teacherChoices.map((teacher) => (
                                    <option key={teacher.id} value={teacher.id}>
                                      {teacher.fullName}
                                    </option>
                                  ))}
                                </select>
                                <button
                                  type="button"
                                  disabled={enrollingSubjectId === subj.id}
                                  onClick={() => handleEnroll(subj.id, defaultTeacherId)}
                                  className="rounded-xl bg-[#244C3A] px-3.5 py-1.5 text-xs font-semibold text-[#FAF8F2] hover:bg-[#1B3B2D] disabled:opacity-50"
                                >
                                  {enrollingSubjectId === subj.id
                                    ? t.common.enrolling
                                    : t.common.enroll}
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        )}

        {tab === 'recordings' && (
          <section className="waka-manuscript-card rounded-2xl p-6">
            <h2 className="font-serif-waka text-lg font-semibold text-[#292D29]">
              {t.student.pastRecordingsTitle}
            </h2>
            {data.recordings.length === 0 ? (
              <p className="mt-3 text-sm text-[#626862]">{t.student.noRecordings}</p>
            ) : (
              <div className="mt-4 divide-y divide-[#E5DFD0]/70 text-sm">
                {data.recordings.map((rec) => (
                  <div key={rec.id} className="flex items-center justify-between py-3.5">
                    <div>
                      <div className="font-medium text-[#292D29]">{rec.subjectName}</div>
                      <div className="text-xs text-[#626862]">
                        {t.common.teacher}: {rec.teacherName} ·{' '}
                        {new Date(rec.scheduledAt).toLocaleString()}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setPlaying({
                          id: rec.id,
                          title: `${rec.subjectName} — ${rec.teacherName}`,
                        })
                      }
                      className="rounded-xl bg-[#244C3A] px-3.5 py-2 text-xs font-semibold text-[#FAF8F2] hover:bg-[#1B3B2D]"
                    >
                      {t.student.watchRecording}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {tab === 'materials' && (
          <section className="waka-manuscript-card rounded-2xl p-6">
            <h2 className="font-serif-waka text-lg font-semibold text-[#292D29]">
              {t.student.materialsTitle}
            </h2>
            {data.materials.length === 0 ? (
              <p className="mt-3 text-sm text-[#626862]">{t.student.noMaterials}</p>
            ) : (
              <div className="mt-4 divide-y divide-[#E5DFD0]/70 text-sm">
                {data.materials.map((mat) => (
                  <div key={mat.id} className="flex items-center justify-between py-3.5">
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
                      className="rounded-xl border border-[#E5DFD0] px-3.5 py-2 text-xs font-medium text-[#292D29] hover:border-[#B89552]"
                    >
                      {t.student.openMaterial}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {tab === 'tuition' && (
          <div className="space-y-6">
            <section className="waka-manuscript-card rounded-2xl p-6">
              <h2 className="font-serif-waka text-lg font-semibold text-[#244C3A]">
                {locale === 'am' ? 'ወርኃዊ የድኅረ ክፍያ ደረሰኝ መላኪያ' : 'Monthly Post-Payment Receipt'}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#626862]">
                {locale === 'am'
                  ? 'ክፍያው ድኅረ ክፍያ ነው (የመጀመሪያውን ሙሉ ወር ትምህርት ከጨረሱ በኋላ ከ20-30 ባለው ጊዜ ውስጥ)። በኢትዮጵያ (Live)፦ 1500 ETB / ወር፣ በሌሎች የአፍሪካ አገራት፦ 3000 ETB / ወር፣ ከአፍሪካ ውጪ፦ $40 / ወር።'
                  : 'Tuition is post-paid between the 20th and 30th after your first full month of classes. Ethiopia (Live): 1,500 ETB / month · Other African countries: 3,000 ETB / month · Outside Africa: $40 / month.'}
              </p>

              <div className="mt-3 rounded-xl border border-[#B89552]/40 bg-[#F3ECDC]/65 p-3 text-xs">
                <div className="font-semibold text-[#244C3A]">
                  {locale === 'am' ? 'ንግድ ባንክ (CBE) አካውንት' : 'Commercial Bank of Ethiopia (CBE)'}
                </div>
                <div className="mt-0.5 font-mono text-sm font-bold text-[#292D29]">
                  1000267314393 — Biruk Abera
                </div>
              </div>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!receiptData) {
                    setFeedback(
                      locale === 'am'
                        ? 'እባክዎ የክፍያ ደረሰኝ ፎቶ ይምረጡ።'
                        : 'Please attach a payment receipt image.',
                    );
                    return;
                  }
                  setSubmittingTuition(true);
                  try {
                    await apiFetch('/tuition', {
                      method: 'POST',
                      body: JSON.stringify({
                        billingMonth,
                        amountLabel,
                        receiptData,
                        note: tuitionNote || undefined,
                      }),
                    });
                    setReceiptData(null);
                    setReceiptName(null);
                    setTuitionNote('');
                    setFeedback(
                      locale === 'am'
                        ? 'የክፍያ ደረሰኙ ተልኳል። አስተዳደሩ ያረጋግጠዋል።'
                        : 'Payment receipt submitted for verification.',
                    );
                    await load();
                  } catch (err) {
                    setFeedback(err instanceof ApiError ? err.message : 'Failed to submit receipt');
                  } finally {
                    setSubmittingTuition(false);
                  }
                }}
                className="mt-5 space-y-4"
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-[#292D29]">
                      {locale === 'am' ? 'የክፍያ ወር' : 'Billing Month'}
                    </label>
                    <input
                      type="month"
                      required
                      value={billingMonth}
                      onChange={(e) => setBillingMonth(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-[#E5DFD0] bg-white px-3.5 py-2 text-sm focus:border-[#244C3A] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#292D29]">
                      {locale === 'am' ? 'የተከፈለው መጠን' : 'Amount Paid'}
                    </label>
                    <select
                      value={amountLabel}
                      onChange={(e) => setAmountLabel(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-[#E5DFD0] bg-white px-3.5 py-2 text-sm focus:border-[#244C3A] focus:outline-none"
                    >
                      <option value="1500 ETB">1500 ETB ({locale === 'am' ? 'ኢትዮጵያ - Live' : 'Ethiopia - Live'})</option>
                      <option value="3000 ETB">3000 ETB ({locale === 'am' ? 'ሌሎች የአፍሪካ አገራት' : 'Other African countries'})</option>
                      <option value="$40">$40 ({locale === 'am' ? 'ከአፍሪካ ውጪ' : 'Outside Africa'})</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#292D29]">
                    {locale === 'am' ? 'ማስታወሻ (አማራጭ)' : 'Note / Transaction Reference (Optional)'}
                  </label>
                  <input
                    type="text"
                    value={tuitionNote}
                    onChange={(e) => setTuitionNote(e.target.value)}
                    placeholder="FT..."
                    className="mt-1.5 w-full rounded-xl border border-[#E5DFD0] bg-white px-3.5 py-2 text-sm focus:border-[#244C3A] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#292D29]">
                    {locale === 'am' ? 'የክፍያ ደረሰኝ / Screenshot *' : 'Receipt Image / Screenshot *'}
                  </label>
                  {receiptData ? (
                    <div className="mt-2 flex items-center gap-3 rounded-xl border border-[#E5DFD0] bg-white p-2.5">
                      <img
                        src={receiptData}
                        alt="Receipt preview"
                        className="h-14 w-14 rounded-lg border border-[#E5DFD0] object-cover"
                      />
                      <div className="min-w-0 flex-1 truncate text-xs font-medium text-[#292D29]">
                        {receiptName || 'receipt.jpg'}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setReceiptData(null);
                          setReceiptName(null);
                        }}
                        className="rounded-lg p-1.5 text-[#626862] hover:text-red-700"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ) : (
                    <label className="mt-2 flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[#B89552] bg-white/80 px-4 py-3 text-xs font-medium text-[#244C3A] hover:bg-white">
                      <Upload className="h-4 w-4" />
                      <span>{locale === 'am' ? 'የደረሰኝ ፎቶ ይምረጡ' : 'Choose receipt image'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          compressReceiptImage(
                            file,
                            (dataUrl, name) => {
                              setReceiptData(dataUrl);
                              setReceiptName(name);
                            },
                            (msg) => setFeedback(msg),
                          );
                        }}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={submittingTuition}
                  className="rounded-xl bg-[#244C3A] px-5 py-2.5 text-xs font-semibold text-[#FAF8F2] transition hover:bg-[#1B3B2D] disabled:opacity-50"
                >
                  {submittingTuition
                    ? locale === 'am'
                      ? 'በመላክ ላይ...'
                      : 'Submitting...'
                    : locale === 'am'
                      ? 'ደረሰኝ ላክ'
                      : 'Submit Receipt'}
                </button>
              </form>
            </section>

            <section className="waka-manuscript-card rounded-2xl p-6">
              <h3 className="font-serif-waka text-lg font-semibold text-[#292D29]">
                {locale === 'am' ? 'የተላኩ ደረሰኞች' : 'Submitted Receipts'}
              </h3>
              {tuitionReceipts.length === 0 ? (
                <p className="mt-3 text-sm text-[#626862]">
                  {locale === 'am' ? 'እስካሁን የተላከ የክፍያ ደረሰኝ የለም።' : 'No tuition receipts submitted yet.'}
                </p>
              ) : (
                <div className="mt-4 divide-y divide-[#E5DFD0]/70 text-sm">
                  {tuitionReceipts.map((r) => (
                    <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                      <div>
                        <div className="font-medium text-[#292D29]">
                          {r.billingMonth} · {r.amountLabel}
                        </div>
                        <div className="text-xs text-[#626862]">
                          {new Date(r.createdAt).toLocaleDateString()}
                          {r.note ? ` · ${r.note}` : ''}
                        </div>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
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
                  ))}
                </div>
              )}
            </section>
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
