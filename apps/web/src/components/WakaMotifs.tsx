'use client';

export function WakaCrossMark({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Understated Ethiopian geometric cross motif */}
      <rect
        x="4"
        y="4"
        width="28"
        height="28"
        rx="6"
        stroke="#B89552"
        strokeWidth="1.25"
        strokeOpacity="0.65"
      />
      <path
        d="M18 8V28M8 18H28"
        stroke="#244C3A"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M15 11H21M15 25H21M11 15V21M25 15V21"
        stroke="#244C3A"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <circle cx="18" cy="18" r="2.2" fill="#B89552" />
    </svg>
  );
}

export function WakaBrand({ subtitle }: { subtitle?: string }) {
  return (
    <div className="flex items-center gap-3">
      <WakaCrossMark className="h-9 w-9 shrink-0" />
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
