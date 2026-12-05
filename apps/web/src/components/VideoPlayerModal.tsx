'use client';

import { useEffect, useState } from 'react';
import { apiFetch, ApiError } from '@/lib/api';
import { useI18n } from '@/lib/i18n';

interface Props {
  recordingId: string;
  title: string;
  onClose: () => void;
}

export function VideoPlayerModal({ recordingId, title, onClose }: Props) {
  const { t } = useI18n();
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    apiFetch<{ url: string; expiresInSeconds: number }>(
      `/recordings/${recordingId}/playback-url`,
    )
      .then((res) => {
        if (active) setUrl(res.url);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof ApiError ? err.message : 'Unable to load recording');
        }
      });

    return () => {
      active = false;
    };
  }, [recordingId]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#18261F]/80 p-4 backdrop-blur-xs">
      <div className="w-full max-w-3xl rounded-2xl border border-[#B89552]/30 bg-[#1B2B22] p-6 text-[#FAF8F2] shadow-2xl">
        <div className="flex items-center justify-between pb-4">
          <div>
            <h2 className="font-serif-waka text-xl font-semibold">{title}</h2>
            <p className="text-xs text-[#B89552]">{t.classroom.videoExpires}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-2.5 py-1 text-sm text-[#FAF8F2]/70 hover:bg-white/10 hover:text-white"
          >
            ✕
          </button>
        </div>

        {error ? (
          <div className="rounded-xl border border-red-800 bg-red-950/60 p-4 text-sm text-red-200">
            {error}
          </div>
        ) : !url ? (
          <div className="flex h-64 items-center justify-center text-sm text-[#FAF8F2]/60">
            {t.classroom.generatingLink}
          </div>
        ) : (
          <video
            controls
            autoPlay
            controlsList="nodownload"
            className="max-h-[70vh] w-full rounded-xl bg-black"
            src={url}
          />
        )}
      </div>
    </div>
  );
}
