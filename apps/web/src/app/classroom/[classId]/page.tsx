'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { io } from 'socket.io-client';
import { AuthUser, RoleName } from '@eotc/shared-types';
import { apiFetch, ApiError, getAuthHeaders } from '@/lib/api';
import { LanguageSwitcher, useI18n } from '@/lib/i18n';

interface ClassroomJoinPayload {
  classId: string;
  sessionId: string;
  jitsiRoomId: string;
  subjectName: string;
  departmentName: string;
  teacherName: string;
  isModerator: boolean;
  appId: string;
  jwt: string | null;
  devMode: boolean;
}

type RecStatus = 'IDLE' | 'RECORDING' | 'UPLOADING' | 'FINALIZED' | 'FAILED';

declare global {
  interface Window {
    JitsiMeetExternalAPI?: new (
      domain: string,
      options: Record<string, unknown>,
    ) => { dispose: () => void };
  }
}

export default function ClassroomPage() {
  const { t } = useI18n();
  const { classId } = useParams<{ classId: string }>();
  const searchParams = useSearchParams();
  const isMonitorMode = searchParams.get('monitor') === 'true';
  const router = useRouter();
  const jitsiContainerRef = useRef<HTMLDivElement>(null);
  const jitsiApiRef = useRef<{ dispose: () => void } | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const displayStreamRef = useRef<MediaStream | null>(null);
  const recStartedAtRef = useRef<number | null>(null);

  const [user, setUser] = useState<AuthUser | null>(null);
  const [roomData, setRoomData] = useState<ClassroomJoinPayload | null>(null);
  const [recStatus, setRecStatus] = useState<RecStatus>('IDLE');
  const [recSeconds, setRecSeconds] = useState(0);
  const [recNotice, setRecNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [endedMessage, setEndedMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const apiUrl = '/api';
  const socketBaseUrl = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api').replace(
    /\/api$/,
    '',
  );

  const initClassroom = useCallback(async () => {
    try {
      const me = await apiFetch<AuthUser>('/auth/me');
      setUser(me);

      const canStart =
        me.roles.includes(RoleName.TEACHER) ||
        me.roles.includes(RoleName.SUPER_ADMIN) ||
        me.roles.includes(RoleName.SCHOOL_ADMIN);

      const endpoint = isMonitorMode
        ? `/classrooms/monitor/${classId}`
        : canStart
          ? `/classrooms/start/${classId}`
          : `/classrooms/join/${classId}`;

      const payload = await apiFetch<ClassroomJoinPayload>(endpoint, { method: 'POST' });
      setRoomData(payload);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        router.push('/login');
        return;
      }
      setError(err instanceof ApiError ? err.message : 'Unable to enter classroom');
    } finally {
      setLoading(false);
    }
  }, [classId, router]);

  useEffect(() => {
    initClassroom();
  }, [initClassroom]);

  // Recording duration timer
  useEffect(() => {
    if (recStatus !== 'RECORDING') return;
    const timer = setInterval(() => {
      if (recStartedAtRef.current) {
        setRecSeconds(Math.floor((Date.now() - recStartedAtRef.current) / 1000));
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [recStatus]);

  // Socket.IO listener for classroom:ended & recording:state
  useEffect(() => {
    if (!roomData) return;

    const socket = io(`${socketBaseUrl}/classrooms`, { withCredentials: true });
    socket.emit('joinClassroomRoom', { classId: roomData.classId });

    socket.on('classroom:ended', () => {
      jitsiApiRef.current?.dispose();
      setEndedMessage('The teacher has ended this lesson.');
    });

    socket.on('recording:state', (payload: { status: RecStatus }) => {
      if (!roomData.isModerator && payload?.status) {
        setRecStatus(payload.status);
      }
    });

    return () => {
      socket.disconnect();
    };
  }, [roomData, socketBaseUrl]);

  // Mount 8x8 JaaS JitsiMeetExternalAPI when configured
  useEffect(() => {
    if (!roomData || roomData.devMode || !roomData.jwt || !jitsiContainerRef.current) return;

    const script = document.createElement('script');
    script.src = `https://8x8.vc/${roomData.appId}/external_api.js`;
    script.async = true;
    script.onload = () => {
      if (!window.JitsiMeetExternalAPI || !jitsiContainerRef.current) return;
      const toolbarButtons = isMonitorMode
        ? ['hangup', 'settings']
        : roomData.isModerator
          ? ['microphone', 'camera', 'desktop', 'tileview', 'fullscreen', 'settings', 'hangup']
          : ['microphone', 'camera', 'tileview', 'fullscreen', 'settings', 'hangup'];

      jitsiApiRef.current = new window.JitsiMeetExternalAPI('8x8.vc', {
        roomName: `${roomData.appId}/${roomData.jitsiRoomId}`,
        jwt: roomData.jwt,
        parentNode: jitsiContainerRef.current,
        width: '100%',
        height: '100%',
        configOverwrite: {
          prejoinPageEnabled: false,
          startWithAudioMuted: isMonitorMode,
          startWithVideoMuted: isMonitorMode,
          // Keep Acoustic Echo Cancellation (AEC) & Auto Gain Control (AGC) enabled to prevent feedback/echo;
          // only disable Noise Suppression (NS) so liturgical chant & Begena tones are preserved.
          disableAP: false,
          disableAEC: false,
          disableAGC: false,
          disableNS: true,
          enableNoisyMicDetection: false,
          // Strict classroom lockdown: no chat, no link sharing/invites, no profile/contact edits, no reactions/polls
          disableChat: true,
          disableInviteFunctions: true,
          disableProfile: true,
          readOnlyName: true,
          disableReactions: true,
          disablePolls: true,
          disableRemoteControl: true,
          disableThirdPartyRequests: true,
          disableDeepLinking: true,
          hideConferenceSubject: true,
          hideLobbyButton: true,
          toolbarButtons,
        },
        interfaceConfigOverwrite: {
          DISABLE_JOIN_LEAVE_NOTIFICATIONS: true,
          HIDE_INVITE_MORE_HEADER: true,
          DISABLE_FOCUS_INDICATOR: false,
          SHOW_JITSI_WATERMARK: false,
          SHOW_WATERMARK_FOR_GUESTS: false,
          TOOLBAR_ALWAYS_VISIBLE: false,
        },
      });
    };
    document.body.appendChild(script);

    return () => {
      jitsiApiRef.current?.dispose();
      script.remove();
    };
  }, [roomData]);

  async function uploadRecordingBlob(blob: Blob, durationSec: number) {
    if (!roomData) return;
    setRecStatus('UPLOADING');
    setRecNotice('Uploading recording...');

    try {
      const formData = new FormData();
      formData.append('file', blob, `${roomData.sessionId}.webm`);
      formData.append('durationSeconds', String(durationSec));

      const res = await fetch(`${apiUrl}/recordings/${roomData.sessionId}/upload`, {
        method: 'POST',
        credentials: 'include',
        headers: getAuthHeaders(),
        body: formData,
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || `Upload failed (${res.status})`);
      }

      setRecStatus('FINALIZED');
      setRecNotice('Recording saved & finalized.');
    } catch (err) {
      setRecStatus('FAILED');
      setRecNotice('Recording upload failed — administrator alerted.');
      await apiFetch(`/recordings/${roomData.sessionId}/fail`, {
        method: 'POST',
        body: JSON.stringify({
          reason: err instanceof Error ? err.message : 'Upload failed',
        }),
      }).catch(() => {});
    }
  }

  async function handleStartRecording() {
    if (!roomData || recStatus === 'RECORDING') return;
    setRecNotice(null);

    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: true,
      });
      displayStreamRef.current = stream;
      recordedChunksRef.current = [];

      const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
        ? 'video/webm;codecs=vp9,opus'
        : 'video/webm';

      const recorder = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) recordedChunksRef.current.push(e.data);
      };

      const stopPromise = new Promise<void>((resolve) => {
        recorder.onstop = async () => {
          stream.getTracks().forEach((t) => t.stop());
          const durationSec = recStartedAtRef.current
            ? Math.max(1, Math.round((Date.now() - recStartedAtRef.current) / 1000))
            : 0;
          const blob = new Blob(recordedChunksRef.current, { type: 'video/webm' });
          await uploadRecordingBlob(blob, durationSec);
          resolve();
        };
      });

      // Handle user clicking browser's "Stop sharing" bar
      stream.getVideoTracks()[0]?.addEventListener('ended', () => {
        if (recorder.state !== 'inactive') {
          recorder.stop();
        }
      });

      recorder.start(2000);
      recStartedAtRef.current = Date.now();
      setRecSeconds(0);

      // Only mark as RECORDING on backend after MediaRecorder actually started
      await apiFetch(`/recordings/${roomData.sessionId}/start`, { method: 'POST' });
      setRecStatus('RECORDING');

      // Attach promise for handleStopRecording to await if needed
      (recorder as unknown as { _stopPromise?: Promise<void> })._stopPromise = stopPromise;
    } catch (err) {
      displayStreamRef.current?.getTracks().forEach((t) => t.stop());
      setRecStatus('FAILED');
      const reason = err instanceof Error ? err.message : 'Screen capture permission denied';
      setRecNotice(`Recording failed: ${reason}`);
      await apiFetch(`/recordings/${roomData.sessionId}/fail`, {
        method: 'POST',
        body: JSON.stringify({ reason }),
      }).catch(() => {});
    }
  }

  async function handleStopRecording() {
    const recorder = mediaRecorderRef.current;
    if (!recorder || recorder.state === 'inactive') return;
    const p = (recorder as unknown as { _stopPromise?: Promise<void> })._stopPromise;
    recorder.stop();
    if (p) await p;
  }

  async function handleLeave() {
    if (roomData) {
      await apiFetch(`/classrooms/leave/${roomData.sessionId}`, { method: 'POST' }).catch(() => {});
    }
    jitsiApiRef.current?.dispose();
    const isTeacher = user?.roles.includes(RoleName.TEACHER);
    router.push(isTeacher ? '/teacher' : '/student');
  }

  async function handleEndLesson() {
    if (!roomData) return;
    try {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        await handleStopRecording();
      }
      await apiFetch(`/classrooms/end/${roomData.classId}`, { method: 'POST' });
      jitsiApiRef.current?.dispose();
      router.push(user?.roles.includes(RoleName.TEACHER) ? '/teacher' : '/admin');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to end lesson');
    }
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#18261F] text-[#FAF8F2]">
        <p className="text-sm">{t.classroom.authorizing}</p>
      </main>
    );
  }

  if (error || endedMessage) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#FAF8F2] px-4">
        <div className="waka-manuscript-card w-full max-w-md rounded-2xl p-8 text-center">
          <h1 className="font-serif-waka text-xl font-semibold text-[#292D29]">
            {endedMessage ? t.classroom.lessonCompleted : t.classroom.accessDenied}
          </h1>
          <p className="mt-2 text-sm text-[#626862]">{endedMessage || error}</p>
          <div className="mt-6 flex items-center justify-center gap-3">
            {!endedMessage && (
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setLoading(true);
                  initClassroom();
                }}
                className="rounded-xl border border-[#E5DFD0] px-4 py-2.5 text-sm font-semibold text-[#292D29] hover:border-[#B89552]"
              >
                Retry
              </button>
            )}
            <button
              type="button"
              onClick={() => router.back()}
              className="rounded-xl bg-[#244C3A] px-5 py-2.5 text-sm font-semibold text-[#FAF8F2] hover:bg-[#1B3B2D]"
            >
              {t.classroom.returnPortal}
            </button>
          </div>
        </div>
      </main>
    );
  }

  const mm = String(Math.floor(recSeconds / 60)).padStart(2, '0');
  const ss = String(recSeconds % 60).padStart(2, '0');

  return (
    <div className="flex h-screen flex-col bg-[#14201A] text-[#FAF8F2]">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#244C3A] bg-[#1B2B22] px-6 py-3.5">
        <div>
          <h1 className="font-serif-waka text-lg font-semibold">
            {roomData?.subjectName}{' '}
            <span className="font-sans text-xs font-normal text-[#B89552]">
              ({roomData?.departmentName}) · Teacher: {roomData?.teacherName}
            </span>
          </h1>
          <div className="flex items-center gap-3 text-xs text-[#FAF8F2]/60">
            <span className="font-mono">WAKA · {roomData?.jitsiRoomId}</span>
            {recStatus === 'RECORDING' && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-red-950 px-2.5 py-0.5 font-mono text-xs font-semibold text-red-400">
                <span className="h-2 w-2 animate-pulse rounded-full bg-red-500" />
                REC {mm}:{ss}
              </span>
            )}
            {recStatus === 'UPLOADING' && (
              <span className="text-[#B89552]">Uploading recording...</span>
            )}
            {recNotice && recStatus !== 'UPLOADING' && (
              <span className="text-[#FAF8F2]/80">{recNotice}</span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <LanguageSwitcher dark />
          {roomData?.isModerator && recStatus !== 'RECORDING' && recStatus !== 'UPLOADING' && (
            <button
              type="button"
              onClick={handleStartRecording}
              className="rounded-xl bg-[#B89552] px-3.5 py-1.5 text-xs font-semibold text-[#18261F] hover:bg-[#a68444]"
            >
              {t.classroom.startRecording}
            </button>
          )}
          {roomData?.isModerator && recStatus === 'RECORDING' && (
            <button
              type="button"
              onClick={handleStopRecording}
              className="rounded-xl border border-red-500 px-3.5 py-1.5 text-xs font-semibold text-red-300 hover:bg-red-950"
            >
              {t.classroom.stopRecording}
            </button>
          )}
          {roomData?.isModerator && (
            <button
              type="button"
              onClick={handleEndLesson}
              disabled={recStatus === 'UPLOADING'}
              className="rounded-xl bg-red-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-red-800 disabled:opacity-50"
            >
              {t.classroom.endLesson}
            </button>
          )}
          <button
            type="button"
            onClick={handleLeave}
            className="rounded-xl border border-[#244C3A] px-3.5 py-1.5 text-xs font-medium text-[#FAF8F2]/80 hover:bg-[#244C3A]"
          >
            {t.classroom.leave}
          </button>
        </div>
      </header>

      <div className="relative flex-1">
        {roomData?.devMode ? (
          <div className="flex h-full items-center justify-center p-6">
            <div className="max-w-lg rounded-2xl border border-[#244C3A] bg-[#1B2B22] p-6 text-center">
              <span className="inline-block rounded-full bg-[#B89552]/20 px-3 py-1 text-xs font-semibold text-[#B89552]">
                Local Dev Mode (8x8 JaaS Not Configured)
              </span>
              <h2 className="font-serif-waka mt-3 text-xl font-semibold">
                Classroom Authorized &amp; Live
              </h2>
              <p className="mt-2 text-sm text-[#FAF8F2]/70">
                Session <span className="font-mono text-[#FAF8F2]">{roomData.sessionId}</span> is
                active.
              </p>
            </div>
          </div>
        ) : (
          <div ref={jitsiContainerRef} className="h-full w-full" />
        )}
      </div>
    </div>
  );
}
