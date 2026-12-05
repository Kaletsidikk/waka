'use client';

import { useState } from 'react';
import { apiFetch, ApiError } from '@/lib/api';
import { VideoPlayerModal } from '@/components/VideoPlayerModal';
import { useI18n } from '@/lib/i18n';

export interface AdminRecordingRow {
  id: string;
  sessionId: string;
  storageRef: string | null;
  status: string;
  durationSeconds: number | null;
  finalizedAt: string | null;
  published: boolean;
  createdAt: string;
  session: {
    class: {
      id: string;
      scheduledAt: string;
      subject: { id: string; name: string };
      teacher: { id: string; fullName: string };
    };
  };
}

export function RecordingsPanel({
  recordings,
  onRefresh,
  onFeedback,
}: {
  recordings: AdminRecordingRow[];
  onRefresh: () => Promise<void>;
  onFeedback: (msg: string) => void;
}) {
  const { t } = useI18n();
  const [playing, setPlaying] = useState<{ id: string; title: string } | null>(null);
  const failedCount = recordings.filter((r) => r.status === 'FAILED').length;

  async function handleDelete(id: string) {
    try {
      await apiFetch(`/recordings/${id}`, { method: 'DELETE' });
      onFeedback('Recording deleted.');
      await onRefresh();
    } catch (err) {
      onFeedback(err instanceof ApiError ? err.message : 'Failed to delete recording');
    }
  }

  return (
    <div className="space-y-5">
      {failedCount > 0 && (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-5 py-3.5 text-sm text-red-800">
          Alert: {failedCount} recording(s) failed and require administrator review.
        </div>
      )}

      <div className="waka-manuscript-card overflow-hidden rounded-2xl">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#E5DFD0] bg-[#F4EFE3]/60 text-xs font-semibold uppercase tracking-wider text-[#626862]">
            <tr>
              <th className="px-5 py-3.5">{t.admin.recordings.colSubjectTeacher}</th>
              <th className="px-5 py-3.5">{t.common.status}</th>
              <th className="px-5 py-3.5">{t.admin.recordings.colDuration}</th>
              <th className="px-5 py-3.5">{t.admin.recordings.colPublished}</th>
              <th className="px-5 py-3.5">{t.admin.recordings.colFinalized}</th>
              <th className="px-5 py-3.5 text-right">{t.common.actions}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5DFD0]/70">
            {recordings.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-5 py-10 text-center text-[#626862]">
                  {t.admin.recordings.empty}
                </td>
              </tr>
            ) : (
              recordings.map((rec) => (
                <tr key={rec.id} className="hover:bg-[#FAF8F2]/60">
                  <td className="px-5 py-3.5">
                    <div className="font-medium text-[#292D29]">
                      {rec.session.class.subject.name}
                    </div>
                    <div className="text-xs text-[#626862]">
                      {rec.session.class.teacher.fullName} ·{' '}
                      {new Date(rec.session.class.scheduledAt).toLocaleString()}
                    </div>
                  </td>
                  <td className="px-5 py-3.5">
                    <span
                      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        rec.status === 'FINALIZED'
                          ? 'bg-[#244C3A]/10 text-[#244C3A]'
                          : rec.status === 'FAILED'
                            ? 'bg-red-100 text-red-800'
                            : 'bg-[#F3ECDC] text-[#8E6F36]'
                      }`}
                    >
                      {rec.status}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-xs text-[#626862]">
                    {rec.durationSeconds != null ? `${rec.durationSeconds}s` : '—'}
                  </td>
                  <td className="px-5 py-3.5 text-xs text-[#292D29]">
                    {rec.published ? 'Yes' : 'No'}
                  </td>
                  <td className="px-5 py-3.5 text-xs text-[#626862]">
                    {rec.finalizedAt ? new Date(rec.finalizedAt).toLocaleString() : '—'}
                  </td>
                  <td className="space-x-2 px-5 py-3.5 text-right">
                    {rec.status === 'FINALIZED' && rec.storageRef && (
                      <button
                        type="button"
                        onClick={() =>
                          setPlaying({
                            id: rec.id,
                            title: `${rec.session.class.subject.name} — ${rec.session.class.teacher.fullName}`,
                          })
                        }
                        className="rounded-lg bg-[#244C3A] px-3 py-1.5 text-xs font-semibold text-[#FAF8F2] hover:bg-[#1B3B2D]"
                      >
                        Play
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDelete(rec.id)}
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

      {playing && (
        <VideoPlayerModal
          recordingId={playing.id}
          title={playing.title}
          onClose={() => setPlaying(null)}
        />
      )}
    </div>
  );
}
