'use client';

import { useState } from 'react';
import { RoleName } from '@eotc/shared-types';
import { apiFetch, ApiError } from '@/lib/api';
import { DepartmentItem, EnrollmentItem, SimpleUser } from './AcademicsPanel';

export interface ClassRow {
  id: string;
  classType: string;
  scheduledAt: string;
  durationMinutes: number;
  status: string;
  subject: { id: string; name: string; department: { id: string; name: string } };
  teacher: { id: string; fullName: string; email: string };
  participants: { role: string; user: { id: string; fullName: string } }[];
}

interface Props {
  classes: ClassRow[];
  departments: DepartmentItem[];
  enrollments: EnrollmentItem[];
  users: SimpleUser[];
  onRefresh: () => Promise<void>;
  onFeedback: (msg: string) => void;
}

export function SchedulingPanel({
  classes,
  departments,
  enrollments,
  users,
  onRefresh,
  onFeedback,
}: Props) {
  const teachers = users.filter((u) => u.roles.includes(RoleName.TEACHER));
  const allSubjects = departments.flatMap((d) =>
    d.subjects.map((s) => ({ ...s, departmentName: d.name })),
  );

  const [subjectId, setSubjectId] = useState('');
  const [teacherId, setTeacherId] = useState('');
  const [classType, setClassType] = useState<'ONE_TO_ONE' | 'GROUP'>('ONE_TO_ONE');
  const [scheduledAt, setScheduledAt] = useState('');
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const eligibleStudents = subjectId
    ? enrollments.filter((e) => e.subject.id === subjectId).map((e) => e.student)
    : [];

  function toggleStudent(id: string) {
    setSelectedStudentIds((prev) => {
      if (prev.includes(id)) return prev.filter((s) => s !== id);
      const max = classType === 'ONE_TO_ONE' ? 1 : 3;
      if (prev.length >= max) return prev;
      return [...prev, id];
    });
  }

  async function handleSchedule(e: React.FormEvent) {
    e.preventDefault();
    if (selectedStudentIds.length === 0) {
      onFeedback('Select at least one enrolled student.');
      return;
    }
    setSubmitting(true);
    try {
      await apiFetch('/classes', {
        method: 'POST',
        body: JSON.stringify({
          subjectId,
          teacherId,
          classType,
          scheduledAt: new Date(scheduledAt).toISOString(),
          durationMinutes: Number(durationMinutes),
          studentIds: selectedStudentIds,
        }),
      });
      setSelectedStudentIds([]);
      onFeedback('Lesson scheduled successfully.');
      await onRefresh();
    } catch (err) {
      onFeedback(err instanceof ApiError ? err.message : 'Failed to schedule class');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCancel(classId: string) {
    try {
      await apiFetch(`/classes/${classId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'CANCELLED' }),
      });
      onFeedback('Class cancelled.');
      await onRefresh();
    } catch (err) {
      onFeedback(err instanceof ApiError ? err.message : 'Failed to cancel class');
    }
  }

  return (
    <div className="space-y-8">
      <form
        onSubmit={handleSchedule}
        className="waka-manuscript-card space-y-5 rounded-2xl p-6"
      >
        <h3 className="font-serif-waka text-lg font-semibold text-[#292D29]">
          Schedule New Lesson
        </h3>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#626862]">
              Subject
            </label>
            <select
              required
              value={subjectId}
              onChange={(e) => {
                setSubjectId(e.target.value);
                setSelectedStudentIds([]);
              }}
              className="mt-1.5 w-full rounded-xl border border-[#E5DFD0] bg-[#FAF8F2]/60 px-3 py-2 text-sm focus:border-[#244C3A] focus:outline-none"
            >
              <option value="">Select subject...</option>
              {allSubjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.departmentName} — {s.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#626862]">
              Teacher
            </label>
            <select
              required
              value={teacherId}
              onChange={(e) => setTeacherId(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#E5DFD0] bg-[#FAF8F2]/60 px-3 py-2 text-sm focus:border-[#244C3A] focus:outline-none"
            >
              <option value="">Select teacher...</option>
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.fullName}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#626862]">
              Date &amp; Time
            </label>
            <input
              type="datetime-local"
              required
              value={scheduledAt}
              onChange={(e) => setScheduledAt(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#E5DFD0] bg-[#FAF8F2]/60 px-3 py-2 text-sm focus:border-[#244C3A] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#626862]">
                Type
              </label>
              <select
                value={classType}
                onChange={(e) => {
                  const next = e.target.value as 'ONE_TO_ONE' | 'GROUP';
                  setClassType(next);
                  if (next === 'ONE_TO_ONE' && selectedStudentIds.length > 1) {
                    setSelectedStudentIds(selectedStudentIds.slice(0, 1));
                  }
                }}
                className="mt-1.5 w-full rounded-xl border border-[#E5DFD0] bg-[#FAF8F2]/60 px-2.5 py-2 text-sm focus:border-[#244C3A] focus:outline-none"
              >
                <option value="ONE_TO_ONE">1-to-1</option>
                <option value="GROUP">Group (≤3)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#626862]">
                Minutes
              </label>
              <input
                type="number"
                min={15}
                max={180}
                step={15}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                className="mt-1.5 w-full rounded-xl border border-[#E5DFD0] bg-[#FAF8F2]/60 px-2.5 py-2 text-sm focus:border-[#244C3A] focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#626862]">
            Enrolled Students ({selectedStudentIds.length}/
            {classType === 'ONE_TO_ONE' ? 1 : 3} selected)
          </label>
          {!subjectId ? (
            <p className="mt-1.5 text-xs text-[#626862]">Select a subject first.</p>
          ) : eligibleStudents.length === 0 ? (
            <p className="mt-1.5 text-xs text-[#B89552]">
              No students are enrolled in this subject yet.
            </p>
          ) : (
            <div className="mt-2.5 flex flex-wrap gap-2">
              {eligibleStudents.map((st) => {
                const checked = selectedStudentIds.includes(st.id);
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => toggleStudent(st.id)}
                    className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                      checked
                        ? 'border-[#244C3A] bg-[#244C3A] text-[#FAF8F2]'
                        : 'border-[#E5DFD0] bg-[#FAF8F2] text-[#292D29] hover:border-[#B89552]'
                    }`}
                  >
                    {st.fullName}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="rounded-xl bg-[#244C3A] px-5 py-2.5 text-sm font-semibold text-[#FAF8F2] transition hover:bg-[#1B3B2D] disabled:opacity-50"
          >
            {submitting ? 'Scheduling...' : 'Schedule Lesson'}
          </button>
        </div>
      </form>

      <div className="waka-manuscript-card overflow-hidden rounded-2xl">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#E5DFD0] bg-[#F4EFE3]/60 text-xs font-semibold uppercase tracking-wider text-[#626862]">
            <tr>
              <th className="px-5 py-3.5">Subject</th>
              <th className="px-5 py-3.5">Teacher</th>
              <th className="px-5 py-3.5">Students</th>
              <th className="px-5 py-3.5">Date &amp; Duration</th>
              <th className="px-5 py-3.5">Status</th>
              <th className="px-5 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5DFD0]/70">
            {classes.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-5 py-10 text-center text-[#626862]">
                  No classes scheduled yet.
                </td>
              </tr>
            ) : (
              classes.map((cls) => (
                <tr key={cls.id} className="hover:bg-[#FAF8F2]/60">
                  <td className="px-5 py-3.5">
                    <div className="font-medium text-[#292D29]">{cls.subject.name}</div>
                    <div className="text-xs text-[#626862]">
                      {cls.subject.department.name} · {cls.classType}
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-[#292D29]">{cls.teacher.fullName}</td>
                  <td className="px-5 py-3.5 text-xs text-[#626862]">
                    {cls.participants
                      .filter((p) => p.role === 'STUDENT')
                      .map((p) => p.user.fullName)
                      .join(', ')}
                  </td>
                  <td className="px-5 py-3.5 text-xs text-[#626862]">
                    {new Date(cls.scheduledAt).toLocaleString()} ({cls.durationMinutes}m)
                  </td>
                  <td className="px-5 py-3.5">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        cls.status === 'LIVE'
                          ? 'bg-[#244C3A] text-[#FAF8F2]'
                          : 'bg-[#F3ECDC] text-[#292D29]'
                      }`}
                    >
                      {cls.status}
                    </span>
                  </td>
                  <td className="space-x-2 px-5 py-3.5 text-right">
                    {cls.status === 'LIVE' && (
                      <a
                        href={`/classroom/${cls.id}?monitor=true`}
                        className="inline-block rounded-lg bg-[#244C3A] px-3 py-1.5 text-xs font-semibold text-[#FAF8F2] hover:bg-[#1B3B2D]"
                      >
                        Monitor Live
                      </a>
                    )}
                    {cls.status === 'SCHEDULED' && (
                      <button
                        type="button"
                        onClick={() => handleCancel(cls.id)}
                        className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
                      >
                        Cancel
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
