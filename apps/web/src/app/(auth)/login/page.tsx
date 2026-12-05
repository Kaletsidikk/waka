'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { WakaBrand, WakaDivider } from '@/components/WakaMotifs';
import { LanguageSwitcher, useI18n } from '@/lib/i18n';

export default function LoginPage() {
  const { t } = useI18n();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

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
    <main className="waka-lattice-bg flex min-h-screen items-center justify-center bg-[#FAF8F2] px-6 py-12">
      <div className="waka-manuscript-card relative w-full max-w-md overflow-hidden rounded-3xl p-8 sm:p-10">
        <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#244C3A] via-[#B89552] to-[#244C3A]" />

        <div className="flex items-start justify-between gap-3">
          <Link href="/" className="inline-block">
            <WakaBrand subtitle={t.brand.educationPortal} />
          </Link>
          <LanguageSwitcher />
        </div>

        <WakaDivider className="my-6" />

        <h1 className="font-serif-waka text-2xl font-semibold text-[#292D29]">
          {t.login.welcomeBack}
        </h1>
        <p className="mt-1 text-sm text-[#626862]">{t.login.subtitle}</p>

        {error && (
          <div className="mt-5 rounded-xl border border-red-200 bg-red-50/80 px-4 py-3 text-sm text-red-800">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#626862]">
              {t.login.emailLabel}
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#E5DFD0] bg-[#FAF8F2]/60 px-4 py-2.5 text-sm text-[#292D29] transition focus:border-[#244C3A] focus:bg-white focus:outline-none"
              placeholder="you@eotc-school.org"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#626862]">
              {t.login.passwordLabel}
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#E5DFD0] bg-[#FAF8F2]/60 px-4 py-2.5 text-sm text-[#292D29] transition focus:border-[#244C3A] focus:bg-white focus:outline-none"
              placeholder="••••••••"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-[#244C3A] px-4 py-3 text-sm font-semibold text-[#FAF8F2] transition hover:bg-[#1B3B2D] disabled:opacity-50"
          >
            {loading ? t.login.submitting : t.login.submit}
          </button>
        </form>
      </div>
    </main>
  );
}
