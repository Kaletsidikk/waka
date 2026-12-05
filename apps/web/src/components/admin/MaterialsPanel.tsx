'use client';

import { useState } from 'react';
import { apiFetch, ApiError, getAuthHeaders } from '@/lib/api';
import { DepartmentItem } from './AcademicsPanel';
import { useI18n } from '@/lib/i18n';

export interface AdminMaterialRow {
  id: string;
  title: string;
  mimeType: string;
  createdAt: string;
  subject: {
    id: string;
    name: string;
    department: { id: string; name: string };
  };
  uploader: { id: string; fullName: string };
}

interface Props {
  materials: AdminMaterialRow[];
  departments: DepartmentItem[];
  onRefresh: () => Promise<void>;
  onFeedback: (msg: string) => void;
}

export function MaterialsPanel({ materials, departments, onRefresh, onFeedback }: Props) {
  const { t } = useI18n();
  const allSubjects = departments.flatMap((d) =>
    d.subjects.map((s) => ({ ...s, departmentName: d.name })),
  );

  const [subjectId, setSubjectId] = useState('');
  const [title, setTitle] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!file || !subjectId || !title.trim()) return;

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('subjectId', subjectId);
      formData.append('title', title.trim());

      const res = await fetch(`${apiUrl}/materials`, {
        method: 'POST',
        credentials: 'include',
        headers: getAuthHeaders(),
        body: formData,
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || 'Upload failed');
      }

      setTitle('');
      setFile(null);
      onFeedback('Learning material uploaded.');
      await onRefresh();
    } catch (err) {
      onFeedback(err instanceof Error ? err.message : 'Failed to upload material');
    } finally {
      setUploading(false);
    }
  }

  async function handleOpen(id: string) {
    try {
      const { url } = await apiFetch<{ url: string }>(`/materials/${id}/download-url`);
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (err) {
      onFeedback(err instanceof ApiError ? err.message : 'Failed to open material');
    }
  }

  async function handleDelete(id: string) {
    try {
      await apiFetch(`/materials/${id}`, { method: 'DELETE' });
      onFeedback('Material deleted.');
      await onRefresh();
    } catch (err) {
      onFeedback(err instanceof ApiError ? err.message : 'Failed to delete material');
    }
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleUpload}
        className="waka-manuscript-card grid gap-4 rounded-2xl p-6 sm:grid-cols-4"
      >
        <select
          required
          value={subjectId}
          onChange={(e) => setSubjectId(e.target.value)}
          className="rounded-xl border border-[#E5DFD0] bg-[#FAF8F2]/60 px-3.5 py-2 text-sm focus:border-[#244C3A] focus:outline-none"
        >
          <option value="">Select subject...</option>
          {allSubjects.map((s) => (
            <option key={s.id} value={s.id}>
              {s.departmentName} — {s.name}
            </option>
          ))}
        </select>

        <input
          type="text"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Material title (e.g. Zema Notes PDF)"
          className="rounded-xl border border-[#E5DFD0] bg-[#FAF8F2]/60 px-3.5 py-2 text-sm focus:border-[#244C3A] focus:outline-none"
        />

        <input
          type="file"
          required
          onChange={(e) => setFile(e.target.files?.[0] || null)}
          className="rounded-xl border border-[#E5DFD0] bg-[#FAF8F2]/60 px-3 py-2 text-xs"
        />

        <button
          type="submit"
          disabled={uploading}
          className="rounded-xl bg-[#244C3A] px-4 py-2 text-sm font-semibold text-[#FAF8F2] transition hover:bg-[#1B3B2D] disabled:opacity-50"
        >
          {uploading ? t.admin.materials.uploading : t.admin.materials.uploadBtn}
        </button>
      </form>

      <div className="waka-manuscript-card overflow-hidden rounded-2xl">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#E5DFD0] bg-[#F4EFE3]/60 text-xs font-semibold uppercase tracking-wider text-[#626862]">
            <tr>
              <th className="px-5 py-3.5">{t.admin.materials.colTitle}</th>
              <th className="px-5 py-3.5">{t.common.subject}</th>
              <th className="px-5 py-3.5">{t.admin.materials.colType}</th>
              <th className="px-5 py-3.5">{t.admin.materials.colUploadedBy}</th>
              <th className="px-5 py-3.5 text-right">{t.common.actions}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5DFD0]/70">
            {materials.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-5 py-10 text-center text-[#626862]">
                  {t.admin.materials.empty}
                </td>
              </tr>
            ) : (
              materials.map((m) => (
                <tr key={m.id} className="hover:bg-[#FAF8F2]/60">
                  <td className="px-5 py-3.5 font-medium text-[#292D29]">{m.title}</td>
                  <td className="px-5 py-3.5 text-[#292D29]">
                    {m.subject.name}{' '}
                    <span className="text-xs text-[#626862]">({m.subject.department.name})</span>
                  </td>
                  <td className="px-5 py-3.5 font-mono text-xs text-[#626862]">{m.mimeType}</td>
                  <td className="px-5 py-3.5 text-xs text-[#626862]">{m.uploader.fullName}</td>
                  <td className="space-x-2 px-5 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => handleOpen(m.id)}
                      className="rounded-lg border border-[#E5DFD0] px-3 py-1.5 text-xs font-medium text-[#292D29] hover:border-[#B89552]"
                    >
                      Open
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(m.id)}
                      className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
                    >
                      Delete
                    </button>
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
