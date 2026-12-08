'use client';

import React from 'react';
import { WakaCrossMark } from '@/components/WakaMotifs';

interface WakaLoaderProps {
  label?: string;
  dark?: boolean;
  skeleton?: boolean;
}

function LogoSpinner({ label, dark = false }: { label?: string; dark?: boolean }) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 text-center">
      <div className="relative flex h-24 w-24 items-center justify-center">
        {/* Soft ambient halo */}
        <div
          className={`absolute inset-0 rounded-full blur-xl ${
            dark ? 'bg-[#B89552]/25' : 'bg-[#B89552]/20'
          }`}
        />

        {/* Outer gold precision arc */}
        <div
          className="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-t-[#B89552] border-r-[#B89552]/40"
          style={{ animationDuration: '1.4s' }}
        />

        {/* Inner counter-rotating forest/emerald arc */}
        <div
          className={`absolute inset-2 animate-spin rounded-full border-2 border-transparent ${
            dark
              ? 'border-b-[#E3C88D] border-l-[#E3C88D]/30'
              : 'border-b-[#244C3A] border-l-[#244C3A]/30'
          }`}
          style={{ animationDuration: '2s', animationDirection: 'reverse' }}
        />

        {/* Frosted logo medallion */}
        <div
          className={`relative flex h-14 w-14 items-center justify-center rounded-2xl border shadow-md backdrop-blur-md ${
            dark
              ? 'border-[#E3C88D]/30 bg-[#1B2B22]/90'
              : 'border-white/80 bg-white/90'
          }`}
        >
          <WakaCrossMark className="h-10 w-10 rounded-lg border-0 bg-transparent" />
        </div>
      </div>

      {/* Google/YouTube-style indeterminate progress rail */}
      <div
        className={`h-1 w-40 overflow-hidden rounded-full ${
          dark ? 'bg-white/10' : 'bg-[#E5DFD0]'
        }`}
      >
        <div className="waka-progress-bar h-full w-1/2 rounded-full bg-gradient-to-r from-[#244C3A] via-[#B89552] to-[#244C3A]" />
      </div>

      {label && (
        <p
          className={`text-xs font-medium tracking-wide ${
            dark ? 'text-[#FAF8F2]/75' : 'text-[#626862]'
          }`}
        >
          {label}
        </p>
      )}
    </div>
  );
}

export function WakaLoader({ label, dark = false, skeleton = false }: WakaLoaderProps) {
  if (!skeleton) {
    return (
      <main
        className={`flex min-h-screen items-center justify-center px-4 ${
          dark ? 'bg-[#18261F]' : 'waka-lattice-bg bg-[#FAF8F2]'
        }`}
      >
        <LogoSpinner label={label} dark={dark} />
      </main>
    );
  }

  return (
    <div className="waka-lattice-bg relative flex min-h-screen bg-[#FAF8F2]">
      {/* Collapsed sidebar skeleton on desktop */}
      <aside className="hidden w-20 shrink-0 flex-col items-center justify-between border-r border-[#E5DFD0]/75 bg-white/70 py-6 backdrop-blur-xl lg:flex">
        <div className="space-y-6">
          <div className="waka-skeleton h-10 w-10 rounded-xl bg-[#E5DFD0]/60" />
          <div className="space-y-3 pt-2">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="waka-skeleton h-10 w-10 rounded-xl bg-[#E5DFD0]/50" />
            ))}
          </div>
        </div>
        <div className="waka-skeleton h-6 w-10 rounded-lg bg-[#E5DFD0]/50" />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Solid top bar skeleton */}
        <header className="flex items-center justify-between border-b border-[#E5DFD0] bg-white px-5 py-4 sm:px-8">
          <div className="flex items-center gap-3">
            <div className="waka-skeleton h-9 w-9 rounded-xl bg-[#E5DFD0]/60 lg:hidden" />
            <div className="waka-skeleton h-6 w-40 rounded-lg bg-[#E5DFD0]/70" />
          </div>
          <div className="waka-skeleton h-10 w-10 rounded-full bg-[#E5DFD0]/70" />
        </header>

        <main className="relative mx-auto w-full max-w-6xl flex-1 space-y-8 px-5 py-8 sm:px-8">
          {/* Skeleton stat cards */}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="waka-manuscript-card rounded-2xl p-5">
                <div className="waka-skeleton h-3.5 w-20 rounded bg-[#E5DFD0]/60" />
                <div className="waka-skeleton mt-4 h-8 w-14 rounded-lg bg-[#E5DFD0]/70" />
              </div>
            ))}
          </div>

          {/* Centered branded loader over content skeleton */}
          <div className="waka-manuscript-card flex min-h-[260px] flex-col items-center justify-center rounded-2xl p-8">
            <LogoSpinner label={label} />
          </div>
        </main>
      </div>
    </div>
  );
}
