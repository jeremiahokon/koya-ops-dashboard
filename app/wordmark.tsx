export function Wordmark({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="grid size-8 place-items-center rounded-[4px] bg-mint text-forest-900" aria-hidden>
        <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
          <path d="M5 19V5M5 12l7-7M5 12l7 7M15 19v-5M19 19V9" />
        </svg>
      </span>
      <span className="text-[15px] font-semibold tracking-tight text-white">
        Koya Talent{!compact && <span className="font-normal text-white/60"> · Ops Report</span>}
      </span>
    </div>
  );
}
