import {SLICE_PALETTE} from '../logic/randomizer.ts';

interface ToolLoadingSpinnerProps {
  toolTitle: string;
}

function buildMiniSlice(idx: number, total: number) {
  const slice = 360 / total;
  const start = ((idx * slice - 90) * Math.PI) / 180;
  const end = (((idx + 1) * slice - 90) * Math.PI) / 180;
  const r = 34;
  const x1 = 40 + r * Math.cos(start);
  const y1 = 40 + r * Math.sin(start);
  const x2 = 40 + r * Math.cos(end);
  const y2 = 40 + r * Math.sin(end);
  return `M 40 40 L ${x1} ${y1} A ${r} ${r} 0 0 1 ${x2} ${y2} Z`;
}

export function ToolLoadingSpinner({toolTitle}: ToolLoadingSpinnerProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[420px] flex-col items-center justify-center rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-lg dark:border-slate-800 dark:bg-[#0F172A]"
    >
      <div className="relative flex h-24 w-24 items-center justify-center">
        {/* Top pointer */}
        <svg
          width="14"
          height="16"
          viewBox="0 0 14 16"
          fill="none"
          aria-hidden="true"
          className="absolute -top-1 z-10"
        >
          <path d="M7 15L1 2H13L7 15Z" className="fill-slate-900 dark:fill-cyan-300" />
        </svg>

        {/* Small Spinning Wheel */}
        <svg
          width="80"
          height="80"
          viewBox="0 0 80 80"
          className="animate-loader-wheel drop-shadow-md"
          aria-hidden="true"
        >
          {Array.from({length: 6}, (_, idx) => (
            <path
              key={idx}
              d={buildMiniSlice(idx, 6)}
              fill={SLICE_PALETTE[idx].bg}
              stroke="rgba(255,255,255,0.45)"
              strokeWidth="1.2"
            />
          ))}
          <circle cx="40" cy="40" r="8" className="fill-white dark:fill-[#0F172A]" />
        </svg>
      </div>

      <p className="font-display mt-5 text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100">
        Loading {toolTitle}...
      </p>
      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
        Spinning up your decision arena
      </p>
    </div>
  );
}
