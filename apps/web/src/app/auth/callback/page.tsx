'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { setSessionToken } from '@/lib/api';

export default function AuthCallbackPage() {
  const router = useRouter();

  useEffect(() => {
    const hash = window.location.hash.replace(/^#/, '');
    const params = new URLSearchParams(hash);
    const token = params.get('token');
    const roles = (params.get('roles') || '').split(',');

    if (!token) {
      router.replace('/login?oauthError=Missing+session+token');
      return;
    }

    setSessionToken(token);

    if (roles.includes('SUPER_ADMIN') || roles.includes('SCHOOL_ADMIN')) {
      router.replace('/admin');
    } else if (roles.includes('TEACHER')) {
      router.replace('/teacher');
    } else {
      router.replace('/student');
    }
  }, [router]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#FAF8F2]">
      <p className="text-sm text-[#626862]">Completing sign in...</p>
    </main>
  );
}
