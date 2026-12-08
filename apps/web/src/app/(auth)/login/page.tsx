'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { WakaBrand, WakaDivider } from '@/components/WakaMotifs';
import { WakaLoader } from '@/components/WakaLoader';
import { setSessionToken } from '@/lib/api';
import { useI18n } from '@/lib/i18n';

function LoginCard() {
  const { t } = useI18n();
  const router = useRouter();
  const searchParams = useSearchParams();
  const oauthStatus = searchParams.get('oauthStatus');
  const oauthError = searchParams.get('oauthError');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const apiUrl = '/api';

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch(`${apiUrl}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Invalid credentials');
        return;
      }

      if (data.sessionToken) {
        setSessionToken(data.sessionToken);
      }

      const roles: string[] = data.user?.roles || [];
      if (roles.includes('SUPER_ADMIN') || roles.includes('SCHOOL_ADMIN')) {
        router.push('/admin');
      } else if (roles.includes('TEACHER')) {
        router.push('/teacher');
      } else {
        router.push('/student');
      }
    } catch {
      setError(t.login.serverError);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="waka-manuscript-card relative w-full max-w-[430px] overflow-hidden rounded-3xl shadow-[0_20px_60px_-15px_rgba(36,76,58,0.18)]">
      {/* Manuscript artwork header banner */}
      <div className="relative aspect-[16/5.6] w-full overflow-hidden border-b border-[#B89552]/35 bg-[#1B2220]">
        <img
          src="/images/waka-login-banner.webp"
          alt="WAKA Ethiopian Orthodox manuscript heritage banner"
          className="h-[113%] w-full object-cover object-top"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent" />
      </div>

      <div className="p-5 sm:p-8">
        <div className="flex items-center justify-between gap-3">
          <Link href="/" className="inline-block">
            <WakaBrand subtitle={t.brand.educationPortal} />
          </Link>
        </div>

        <WakaDivider className="my-4 sm:my-5" />

        <h1 className="font-serif-waka text-xl font-semibold text-[#292D29] sm:text-2xl">
          {t.login.welcomeBack}
        </h1>
        <p className="mt-0.5 text-xs text-[#626862] sm:text-sm">{t.login.subtitle}</p>

        {oauthStatus === 'pending' && (
          <div className="mt-4 rounded-xl border border-[#B89552]/40 bg-[#F3ECDC] px-3.5 py-2.5 text-xs text-[#292D29] sm:text-sm">
            {t.login.pendingApproval}
          </div>
        )}

        {(error || oauthError) && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50/90 px-3.5 py-2.5 text-xs text-red-800 sm:text-sm">
            {error || oauthError}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5 sm:mt-5 sm:space-y-4">
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#626862]">
              {t.login.emailLabel}
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#E5DFD0] bg-white/75 px-3.5 py-2.5 text-sm text-[#292D29] transition focus:border-[#244C3A] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#626862]">
              {t.login.passwordLabel}
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#E5DFD0] bg-white/75 px-3.5 py-2.5 text-sm text-[#292D29] transition focus:border-[#244C3A] focus:bg-white focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full cursor-pointer touch-manipulation rounded-xl bg-gradient-to-r from-[#244C3A] to-[#1B3B2D] px-4 py-2.5 text-sm font-semibold text-[#FAF8F2] shadow-sm transition hover:opacity-95 active:scale-[0.99] disabled:opacity-50 sm:py-3"
          >
            {loading ? t.login.submitting : t.login.submit}
          </button>
        </form>

        <WakaDivider className="my-4 sm:my-5" />

        <a
          href={`${apiUrl}/auth/google`}
          className="flex w-full touch-manipulation items-center justify-center gap-3 rounded-xl border border-[#E5DFD0] bg-white/80 px-4 py-2.5 text-sm font-medium text-[#292D29] transition hover:border-[#B89552] hover:bg-white active:scale-[0.99]"
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.09.73-2.49 1.16-4.22 1.16-3.24 0-5.99-2.19-6.97-5.13H1.02v3.14C3.05 21.19 7.21 24 12 24Z"
            />
            <path
              fill="#FBBC05"
              d="M5.03 14.02c-.25-.73-.39-1.51-.39-2.32s.14-1.59.39-2.32V6.24H1.02A11.97 11.97 0 0 0 0 11.7c0 1.94.46 3.77 1.02 5.46l4.01-3.14Z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.79 0 3.4.62 4.67 1.83l3.5-3.5C18.07 1.19 15.3 0 12 0 7.21 0 3.05 2.81 1.02 6.86l4.01 3.14c.98-2.94 3.73-5.25 6.97-5.25Z"
            />
          </svg>
          {t.login.continueWithGoogle}
        </a>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <main className="waka-lattice-bg relative flex min-h-dvh items-center justify-center overflow-x-hidden bg-[#FAF8F2] px-4 py-5 sm:px-6 sm:py-10">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-24 -top-24 h-80 w-80 rounded-full bg-[#244C3A]/10 blur-3xl" />
        <div className="absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-[#B89552]/15 blur-3xl" />
      </div>
      <div className="relative z-10 flex w-full justify-center">
        <Suspense fallback={<WakaLoader />}>
          <LoginCard />
        </Suspense>
      </div>
    </main>
  );
}
