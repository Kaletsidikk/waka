'use client';

import { useState } from 'react';
import { RoleName } from '@eotc/shared-types';
import { apiFetch, ApiError } from '@/lib/api';

export interface DepartmentItem {
  id: string;
  name: string;
  description: string | null;
  subjects: { id: string; name: string; description: string | null }[];
  teacherAssignments: {
    id: string;
    user: { id: string; fullName: string; email: string };
  }[];
}

export interface EnrollmentItem {
  id: string;
  status: string;
  enrolledAt: string;
  student: { id: string; fullName: string; email: string };
  teacher: { id: string; fullName: string; email: string };
  subject: {
    id: string;
    name: string;
    department: { id: string; name: string };
  };
}

export interface SimpleUser {
  id: string;
  fullName: string;
  email: string;
  roles: RoleName[];
}

interface Props {
  departments: DepartmentItem[];
  enrollments: EnrollmentItem[];
  users: SimpleUser[];
  onRefresh: () => Promise<void>;
  onFeedback: (msg: string) => void;
}

export function AcademicsPanel({
  departments,
  enrollments,
  users,
  onRefresh,
  onFeedback,
}: Props) {
  const teachers = users.filter((u) => u.roles.includes(RoleName.TEACHER));
  const students = users.filter((u) => u.roles.includes(RoleName.STUDENT));
  const allSubjects = departments.flatMap((d) =>
    d.subjects.map((s) => ({ ...s, departmentName: d.name })),
  );

  const [subjDeptId, setSubjDeptId] = useState(departments[0]?.id || '');
  const [subjName, setSubjName] = useState('');
  const [assignTeacherId, setAssignTeacherId] = useState('');
  const [assignDeptId, setAssignDeptId] = useState(departments[0]?.id || '');
  const [enrollStudentId, setEnrollStudentId] = useState('');
  const [enrollSubjectId, setEnrollSubjectId] = useState('');
  const [enrollTeacherId, setEnrollTeacherId] = useState('');

  async function handleAddSubject(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiFetch('/subjects', {
        method: 'POST',
        body: JSON.stringify({ departmentId: subjDeptId, name: subjName }),
      });
      setSubjName('');
      onFeedback(`Subject "${subjName}" created.`);
      await onRefresh();
    } catch (err) {
      onFeedback(err instanceof ApiError ? err.message : 'Failed to create subject');
    }
  }

  async function handleAssignTeacher(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiFetch('/departments/assign-teacher', {
        method: 'POST',
        body: JSON.stringify({ teacherId: assignTeacherId, departmentId: assignDeptId }),
      });
      onFeedback('Teacher assigned to department.');
      await onRefresh();
    } catch (err) {
      onFeedback(err instanceof ApiError ? err.message : 'Failed to assign teacher');
    }
  }

  async function handleEnrollStudent(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiFetch('/enrollments', {
        method: 'POST',
        body: JSON.stringify({
          studentId: enrollStudentId,
          subjectId: enrollSubjectId,
          teacherId: enrollTeacherId,
        }),
      });
      onFeedback('Student enrolled successfully.');
      await onRefresh();
    } catch (err) {
      onFeedback(err instanceof ApiError ? err.message : 'Failed to enroll student');
    }
  }

  return (
    <div className="space-y-8">
      <div className="grid gap-6 md:grid-cols-3">
        <form
          onSubmit={handleAddSubject}
          className="waka-manuscript-card space-y-3.5 rounded-2xl p-6"
        >
          <h3 className="font-serif-waka text-lg font-semibold text-[#292D29]">Add Subject</h3>
          <select
            required
            value={subjDeptId}
            onChange={(e) => setSubjDeptId(e.target.value)}
            className="w-full rounded-xl border border-[#E5DFD0] bg-[#FAF8F2]/60 px-3.5 py-2 text-sm focus:border-[#244C3A] focus:outline-none"
          >
            <option value="">Select department...</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
          <input
            type="text"
            required
            minLength={2}
            value={subjName}
            onChange={(e) => setSubjName(e.target.value)}
            placeholder="e.g., Tsome Diggua / Begena I"
            className="w-full rounded-xl border border-[#E5DFD0] bg-[#FAF8F2]/60 px-3.5 py-2 text-sm focus:border-[#244C3A] focus:outline-none"
          />
          <button
            type="submit"
            className="w-full rounded-xl bg-[#244C3A] px-3.5 py-2.5 text-sm font-semibold text-[#FAF8F2] transition hover:bg-[#1B3B2D]"
          >
            Add Subject
          </button>
        </form>

        <form
          onSubmit={handleAssignTeacher}
          className="waka-manuscript-card space-y-3.5 rounded-2xl p-6"
        >
          <h3 className="font-serif-waka text-lg font-semibold text-[#292D29]">
            Assign Teacher to Dept
          </h3>
          <select
            required
            value={assignTeacherId}
            onChange={(e) => setAssignTeacherId(e.target.value)}
            className="w-full rounded-xl border border-[#E5DFD0] bg-[#FAF8F2]/60 px-3.5 py-2 text-sm focus:border-[#244C3A] focus:outline-none"
          >
            <option value="">Select teacher...</option>
            {teachers.map((t) => (
              <option key={t.id} value={t.id}>
                {t.fullName}
              </option>
            ))}
          </select>
          <select
            required
            value={assignDeptId}
            onChange={(e) => setAssignDeptId(e.target.value)}
            className="w-full rounded-xl border border-[#E5DFD0] bg-[#FAF8F2]/60 px-3.5 py-2 text-sm focus:border-[#244C3A] focus:outline-none"
          >
            <option value="">Select department...</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="w-full rounded-xl bg-[#244C3A] px-3.5 py-2.5 text-sm font-semibold text-[#FAF8F2] transition hover:bg-[#1B3B2D]"
          >
            Assign Teacher
          </button>
        </form>

        <form
          onSubmit={handleEnrollStudent}
          className="waka-manuscript-card space-y-3.5 rounded-2xl p-6"
        >
          <h3 className="font-serif-waka text-lg font-semibold text-[#292D29]">Enroll Student</h3>
          <select
            required
            value={enrollStudentId}
            onChange={(e) => setEnrollStudentId(e.target.value)}
            className="w-full rounded-xl border border-[#E5DFD0] bg-[#FAF8F2]/60 px-3.5 py-2 text-sm focus:border-[#244C3A] focus:outline-none"
          >
            <option value="">Select student...</option>
            {students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.fullName}
              </option>
            ))}
          </select>
          <select
            required
            value={enrollSubjectId}
            onChange={(e) => setEnrollSubjectId(e.target.value)}
            className="w-full rounded-xl border border-[#E5DFD0] bg-[#FAF8F2]/60 px-3.5 py-2 text-sm focus:border-[#244C3A] focus:outline-none"
          >
            <option value="">Select subject...</option>
            {allSubjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.departmentName} — {s.name}
              </option>
            ))}
          </select>
          <select
            required
            value={enrollTeacherId}
            onChange={(e) => setEnrollTeacherId(e.target.value)}
            className="w-full rounded-xl border border-[#E5DFD0] bg-[#FAF8F2]/60 px-3.5 py-2 text-sm focus:border-[#244C3A] focus:outline-none"
          >
            <option value="">Assign teacher...</option>
            {teachers.map((t) => (
              <option key={t.id} value={t.id}>
                {t.fullName}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="w-full rounded-xl bg-[#244C3A] px-3.5 py-2.5 text-sm font-semibold text-[#FAF8F2] transition hover:bg-[#1B3B2D]"
          >
            Enroll Student
          </button>
        </form>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {departments.map((dept) => (
          <div key={dept.id} className="waka-manuscript-card rounded-2xl p-6">
            <h4 className="font-serif-waka text-lg font-semibold text-[#244C3A]">{dept.name}</h4>
            {dept.description && (
              <p className="mt-1 text-xs text-[#626862]">{dept.description}</p>
            )}
            <div className="mt-4 text-xs leading-relaxed">
              <span className="font-semibold text-[#292D29]">Subjects: </span>
              {dept.subjects.length === 0 ? (
                <span className="text-[#626862]">None yet</span>
              ) : (
                <span className="text-[#626862]">{dept.subjects.map((s) => s.name).join(', ')}</span>
              )}
            </div>
            <div className="mt-1.5 text-xs leading-relaxed">
              <span className="font-semibold text-[#292D29]">Teachers: </span>
              {dept.teacherAssignments.length === 0 ? (
                <span className="text-[#626862]">None assigned</span>
              ) : (
                <span className="text-[#626862]">
                  {dept.teacherAssignments.map((a) => a.user.fullName).join(', ')}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="waka-manuscript-card overflow-hidden rounded-2xl">
        <div className="border-b border-[#E5DFD0] bg-[#F4EFE3]/60 px-5 py-3.5 text-xs font-semibold uppercase tracking-wider text-[#626862]">
          Active Student Enrollments ({enrollments.length})
        </div>
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#E5DFD0] text-xs uppercase tracking-wider text-[#626862]">
            <tr>
              <th className="px-5 py-3">Student</th>
              <th className="px-5 py-3">Subject</th>
              <th className="px-5 py-3">Teacher</th>
              <th className="px-5 py-3">Enrolled</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5DFD0]/70">
            {enrollments.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-5 py-8 text-center text-[#626862]">
                  No student enrollments yet.
                </td>
              </tr>
            ) : (
              enrollments.map((enr) => (
                <tr key={enr.id} className="hover:bg-[#FAF8F2]/60">
                  <td className="px-5 py-3 font-medium text-[#292D29]">{enr.student.fullName}</td>
                  <td className="px-5 py-3 text-[#292D29]">
                    {enr.subject.name}{' '}
                    <span className="text-xs text-[#626862]">({enr.subject.department.name})</span>
                  </td>
                  <td className="px-5 py-3 text-[#292D29]">{enr.teacher.fullName}</td>
                  <td className="px-5 py-3 text-xs text-[#626862]">
                    {new Date(enr.enrolledAt).toLocaleDateString()}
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
