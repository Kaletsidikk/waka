'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { LogIn, MoreVertical } from 'lucide-react';
import { WakaBrand, WakaCrossMark, WakaDivider } from '@/components/WakaMotifs';
import { LanguageSwitcher, useI18n } from '@/lib/i18n';

export default function HomePage() {
  const { locale, t } = useI18n();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    function handleOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setMenuOpen(false);
    }
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [menuOpen]);

  return (
    <div className="min-h-screen bg-[#FAF8F2] text-[#292D29]">
      {/* Minimal Header */}
      <header className="sticky top-0 z-30 border-b border-[#E5DFD0] bg-white shadow-xs">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4 sm:px-10 sm:py-5">
          <WakaBrand />

          <nav className="hidden items-center gap-8 text-sm text-[#626862] sm:flex">
            <a href="#disciplines" className="transition hover:text-[#244C3A]">
              {t.landing.navDisciplines}
            </a>
            <a href="#approach" className="transition hover:text-[#244C3A]">
              {t.landing.navApproach}
            </a>
          </nav>

          {/* Desktop actions */}
          <div className="hidden items-center gap-3 sm:flex">
            <LanguageSwitcher />
            <Link
              href="/login"
              className="rounded-xl bg-[#244C3A] px-5 py-2.5 text-sm font-medium text-[#FAF8F2] transition hover:bg-[#1B3B2D]"
            >
              {t.common.signIn}
            </Link>
          </div>

          {/* Mobile 3-dots menu */}
          <div ref={menuRef} className="relative sm:hidden">
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              aria-label="Open menu"
              className="flex h-10 w-10 cursor-pointer touch-manipulation items-center justify-center rounded-xl border border-[#E5DFD0] bg-white text-[#292D29] shadow-xs transition hover:border-[#B89552] active:scale-95"
            >
              <MoreVertical className="h-5 w-5" />
            </button>

            {menuOpen && (
              <div
                role="menu"
                className="absolute right-0 z-50 mt-2 w-52 origin-top-right rounded-2xl border border-[#E5DFD0] bg-white p-3 shadow-2xl"
              >
                <div className="flex justify-center border-b border-[#E5DFD0] pb-3">
                  <LanguageSwitcher />
                </div>
                <Link
                  href="/login"
                  onClick={() => setMenuOpen(false)}
                  className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-[#244C3A] px-4 py-2.5 text-sm font-medium text-[#FAF8F2] transition hover:bg-[#1B3B2D]"
                >
                  <LogIn className="h-4 w-4" />
                  <span>{t.common.signIn}</span>
                </Link>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Editorial Hero */}
      <section className="mx-auto max-w-6xl px-6 py-14 sm:px-10 sm:py-20">
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-6">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#B89552]">
              {t.landing.heroEyebrow}
            </p>

            <h1 className="font-serif-waka mt-5 text-4xl font-semibold leading-[1.12] tracking-tight text-[#292D29] sm:text-5xl lg:text-6xl">
              {t.landing.heroTitle}
            </h1>

            <p className="mt-6 max-w-xl text-base leading-relaxed text-[#626862] sm:text-lg">
              {t.landing.heroBody}
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-4">
              <Link
                href="/login"
                className="rounded-xl bg-[#244C3A] px-7 py-3.5 text-sm font-semibold text-[#FAF8F2] shadow-sm transition hover:bg-[#1B3B2D]"
              >
                {t.landing.enterSchool}
              </Link>
              <Link
                href="/register"
                className="rounded-xl border border-[#B89552] bg-white px-6 py-3.5 text-sm font-semibold text-[#244C3A] shadow-xs transition hover:bg-[#F3ECDC]"
              >
                {locale === 'am' ? 'መመዝገቢያ' : 'Register'}
              </Link>
              <a
                href="#disciplines"
                className="text-sm font-medium text-[#244C3A] underline-offset-4 hover:underline"
              >
                {t.landing.exploreDisciplines}
              </a>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative mx-auto max-w-md overflow-hidden rounded-3xl border border-[#E5DFD0] bg-white p-3 shadow-[0_20px_50px_-20px_rgba(36,76,58,0.14)]">
              <img
                src="/images/waka-hero.jpg"
                alt="Minimalist Ethiopian Orthodox manuscript illustration with geometric cross and Begena"
                className="h-auto w-full rounded-2xl object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-6 sm:px-10">
        <WakaDivider />
      </div>

      {/* Five Sacred Disciplines */}
      <section id="disciplines" className="mx-auto max-w-6xl px-6 py-16 sm:px-10 sm:py-24">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#B89552]">
            {t.landing.curriculumEyebrow}
          </p>
          <h2 className="font-serif-waka mt-3 text-3xl font-semibold text-[#292D29] sm:text-4xl">
            {t.landing.curriculumTitle}
          </h2>
          <p className="mt-3 text-base leading-relaxed text-[#626862]">
            {t.landing.curriculumSubtitle}
          </p>
        </div>

        <div className="mt-12 divide-y divide-[#E5DFD0] border-y border-[#E5DFD0]">
          {t.landing.disciplines.map((item) => (
            <div
              key={item.name}
              className="grid gap-3 py-7 sm:grid-cols-12 sm:items-baseline sm:gap-8"
            >
              <div className="flex items-baseline gap-3 sm:col-span-4">
                <span className="font-serif-waka text-2xl font-semibold text-[#244C3A]">
                  {item.name}
                </span>
                {locale === 'en' && (
                  <span className="text-sm font-medium text-[#B89552]">{item.ethiopic}</span>
                )}
              </div>
              <p className="text-sm leading-relaxed text-[#626862] sm:col-span-8">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Three Quiet Pillars */}
      <section id="approach" className="border-t border-[#E5DFD0] bg-[#F4EFE3]/55">
        <div className="mx-auto max-w-6xl px-6 py-16 sm:px-10 sm:py-24">
          <div className="max-w-xl">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#B89552]">
              {t.landing.approachEyebrow}
            </p>
            <h2 className="font-serif-waka mt-3 text-3xl font-semibold text-[#292D29] sm:text-4xl">
              {t.landing.approachTitle}
            </h2>
          </div>

          <div className="mt-12 grid gap-10 md:grid-cols-3">
            {t.landing.pillars.map((pillar) => (
              <div key={pillar.number} className="space-y-3">
                <div className="font-mono text-xs font-semibold text-[#B89552]">
                  {pillar.number}
                </div>
                <h3 className="font-serif-waka text-xl font-semibold text-[#244C3A]">
                  {pillar.title}
                </h3>
                <p className="text-sm leading-relaxed text-[#626862]">{pillar.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Minimal Footer */}
      <footer className="border-t border-[#E5DFD0] bg-[#FAF8F2]">
        <div className="mx-auto flex max-w-6xl items-center justify-center px-6 py-8 sm:px-10">
          <div className="flex items-center gap-3">
            <WakaCrossMark className="h-6 w-6" />
            <span className="font-serif-waka text-base font-semibold text-[#244C3A]">
              {t.brand.name} · {t.brand.amharic}
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
