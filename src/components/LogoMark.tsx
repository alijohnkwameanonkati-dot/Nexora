interface LogoMarkProps {
  tone?: 'light' | 'dark';
}

export function LogoMark({ tone = 'light' }: LogoMarkProps) {
  const textColor = tone === 'light' ? 'text-white' : 'text-slate-900';

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <svg
        width="28"
        height="28"
        viewBox="0 0 28 28"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <defs>
          <linearGradient id="webnix-logo-grad" x1="0" y1="0" x2="28" y2="28" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#22D3EE" />
            <stop offset="100%" stopColor="#E879F9" />
          </linearGradient>
        </defs>
        <rect width="28" height="28" rx="7" fill="#070811" />
        <rect
          x="0.75"
          y="0.75"
          width="26.5"
          height="26.5"
          rx="6.25"
          stroke="url(#webnix-logo-grad)"
          strokeWidth="1.5"
        />
        <path
          d="M6.5 9L10 19.5L14 11.5L18 19.5L21.5 9"
          stroke="url(#webnix-logo-grad)"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className={`font-display text-[18px] font-bold tracking-tight whitespace-nowrap shrink-0 ${textColor}`}>
        Webnix
      </span>
    </span>
  );
}
