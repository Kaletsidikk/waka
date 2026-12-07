'use client';

export function WakaCrossMark({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <img
      src="/images/waka-logo.jpg"
      alt="WAKA logo"
      className={`${className} rounded-xl border border-[#E5DFD0]/70 bg-[#FAF8F2] object-contain`}
    />
  );
}

export function WakaBrand({ subtitle }: { subtitle?: string }) {
  return (
    <div className="flex items-center gap-3">
      <WakaCrossMark className="h-10 w-10 shrink-0" />
      <div>
        <div className="flex items-baseline gap-2">
          <span className="font-serif-waka text-2xl font-bold tracking-wide text-[#244C3A]">
            WAKA
          </span>
          <span className="text-xs font-medium text-[#B89552]">ዋካ</span>
        </div>
        {subtitle && <p className="text-xs text-[#626862]">{subtitle}</p>}
      </div>
    </div>
  );
}

export function WakaDivider({ className = '' }: { className?: string }) {
  return (
    <div className={`flex items-center gap-3 ${className}`} aria-hidden="true">
      <div className="h-px flex-1 bg-[#E5DFD0]" />
      <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
        <path
          d="M7 1L13 7L7 13L1 7L7 1Z"
          stroke="#B89552"
          strokeWidth="1.2"
        />
        <circle cx="7" cy="7" r="1.5" fill="#B89552" />
      </svg>
      <div className="h-px flex-1 bg-[#E5DFD0]" />
    </div>
  );
}
