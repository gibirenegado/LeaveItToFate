import {useEffect, useRef, useState} from 'react';
import {ListChecks, Play, RotateCcw, RotateCw} from 'lucide-react';
import {
  SLICE_PALETTE,
  calculateWheelTargetAngle,
  pickRandomIndex,
} from '../logic/randomizer.ts';
import {useToolFullscreen} from './FullscreenContext.tsx';

interface SpinWheelModeProps {
  options: readonly string[];
  onWinnerSelected: (winner: string) => void;
  onTick: () => void;
  onOpenOptions: () => void;
  spinRequestSignal?: number;
}

const SPIN_DURATION_MS = 4000;

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function buildSlicePath(cx: number, cy: number, r: number, startAngle: number, endAngle: number) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? '0' : '1';
  return `M ${cx} ${cy} L ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y} Z`;
}

export function SpinWheelMode({
  options,
  onWinnerSelected,
  onTick,
  onOpenOptions,
  spinRequestSignal = 0,
}: SpinWheelModeProps) {
  const isCompact = useToolFullscreen();
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [useTransition, setUseTransition] = useState(true);
  const timerRef = useRef<number | null>(null);
  const tickRafRef = useRef<number | null>(null);
  const lastSignalRef = useRef(spinRequestSignal);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      if (tickRafRef.current !== null) {
        window.cancelAnimationFrame(tickRafRef.current);
      }
    };
  }, []);

  const triggerSpin = () => {
    if (spinning || options.length === 0) {
      return;
    }

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const winningIndex = pickRandomIndex(options.length);
    const winnerText = options[winningIndex];
    const startRotation = rotation;
    const targetRotation = calculateWheelTargetAngle(startRotation, winningIndex, options.length, 5);

    if (prefersReduced) {
      setUseTransition(false);
      setRotation(targetRotation);
      onWinnerSelected(winnerText);
      return;
    }

    setUseTransition(true);
    setSpinning(true);
    setRotation(targetRotation);

    const sliceAngle = 360 / options.length;
    const startTime = performance.now();
    let lastSliceBoundary = Math.floor(startRotation / sliceAngle);

    const trackTicks = (now: number) => {
      const t = Math.min(1, (now - startTime) / SPIN_DURATION_MS);
      const eased = 1 - Math.pow(1 - t, 3);
      const currentApprox = startRotation + (targetRotation - startRotation) * eased;
      const boundary = Math.floor(currentApprox / sliceAngle);
      if (boundary !== lastSliceBoundary) {
        lastSliceBoundary = boundary;
        onTick();
      }
      if (t < 1) {
        tickRafRef.current = window.requestAnimationFrame(trackTicks);
      }
    };

    tickRafRef.current = window.requestAnimationFrame(trackTicks);

    timerRef.current = window.setTimeout(() => {
      setSpinning(false);
      onWinnerSelected(winnerText);
    }, SPIN_DURATION_MS);
  };

  useEffect(() => {
    if (spinRequestSignal !== lastSignalRef.current) {
      lastSignalRef.current = spinRequestSignal;
      triggerSpin();
    }
  });

  const handleResetWheel = () => {
    if (spinning) return;
    setUseTransition(true);
    setRotation(0);
  };

  if (options.length === 0) {
    if (isCompact) {
      return (
        <div className="flex min-h-[260px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 p-6 dark:border-slate-700">
          <button
            type="button"
            onClick={onOpenOptions}
            aria-label="Open options"
            title="Options"
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-white transition-colors hover:bg-blue-500"
          >
            <ListChecks className="h-5 w-5" />
          </button>
        </div>
      );
    }
    return (
      <div className="flex min-h-[400px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 p-8 text-center dark:border-slate-700">
        <p className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
          This wheel has no choices yet
        </p>
        <p className="mt-2 max-w-sm text-sm text-slate-600 dark:text-slate-400">
          Add options, upload a list, or load a preset in this tool&apos;s Options panel.
        </p>
        <button
          type="button"
          onClick={onOpenOptions}
          className="mt-5 min-h-[44px] whitespace-nowrap rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-500"
        >
          Add Wheel Options
        </button>
      </div>
    );
  }

  const sliceAngle = 360 / options.length;

  return (
    <div className="flex flex-col items-center">
      <div className="relative flex w-full max-w-[420px] items-center justify-center py-4">
        {/* Fixed top pointer */}
        <div
          aria-hidden="true"
          className="absolute top-0 z-20 flex flex-col items-center drop-shadow-md"
        >
          <svg width="32" height="36" viewBox="0 0 32 36" fill="none">
            <path
              d="M16 34L3 8C1.8 5.6 3.5 2 6.2 2H25.8C28.5 2 30.2 5.6 29 8L16 34Z"
              className="fill-slate-900 stroke-white dark:fill-cyan-300 dark:stroke-slate-950"
              strokeWidth="2.5"
            />
          </svg>
        </div>

        {/* Wheel disc */}
        <div className="relative aspect-square w-full max-w-[380px] rounded-full border-4 border-slate-900/15 p-1.5 shadow-xl dark:border-cyan-400/20">
          <div
            className="h-full w-full rounded-full"
            style={{
              transform: `rotate(${rotation}deg)`,
              transition: useTransition
                ? `transform ${SPIN_DURATION_MS}ms cubic-bezier(0.16, 1, 0.3, 1)`
                : 'none',
            }}
          >
            <svg viewBox="0 0 360 360" className="h-full w-full overflow-visible rounded-full">
              {options.length === 1 ? (
                <g>
                  <circle cx="180" cy="180" r="176" fill={SLICE_PALETTE[0].bg} />
                  <text
                    x="180"
                    y="120"
                    textAnchor="middle"
                    fill={SLICE_PALETTE[0].fg}
                    className="font-display text-[18px] font-bold"
                  >
                    {options[0].length > 18 ? `${options[0].slice(0, 17)}…` : options[0]}
                  </text>
                </g>
              ) : (
                options.map((label, idx) => {
                  const startAngle = idx * sliceAngle;
                  const endAngle = (idx + 1) * sliceAngle;
                  const midAngle = startAngle + sliceAngle / 2;
                  const color = SLICE_PALETTE[idx % SLICE_PALETTE.length];
                  const maxChars = options.length > 12 ? 11 : options.length > 7 ? 13 : 16;
                  const truncated =
                    label.length > maxChars ? `${label.slice(0, maxChars - 1)}…` : label;
                  const fontSize =
                    options.length > 12 ? 10 : options.length > 8 ? 11.5 : options.length > 5 ? 13 : 15;
                  const useHorizontal = options.length === 2;
                  const labelY = useHorizontal ? 86 : 104;
                  const textRotation = useHorizontal
                    ? undefined
                    : `rotate(${midAngle < 180 ? -90 : 90} 180 ${labelY})`;

                  return (
                    <g key={`${label}-${idx}`}>
                      <path
                        d={buildSlicePath(180, 180, 176, startAngle, endAngle)}
                        fill={color.bg}
                        stroke="rgba(255,255,255,0.45)"
                        strokeWidth="1.5"
                      />
                      <g transform={`rotate(${midAngle} 180 180)`}>
                        <text
                          x="180"
                          y={labelY}
                          textAnchor="middle"
                          dominantBaseline="central"
                          fill={color.fg}
                          fontSize={fontSize}
                          fontWeight="700"
                          transform={textRotation}
                        >
                          {truncated}
                        </text>
                      </g>
                    </g>
                  );
                })
              )}
              <circle
                cx="180"
                cy="180"
                r="24"
                className="fill-white stroke-slate-900/15 dark:fill-[#0F172A] dark:stroke-cyan-400/30"
                strokeWidth="3"
              />
            </svg>
          </div>
        </div>
      </div>

      {isCompact ? (
        <div className="mt-4 flex items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={triggerSpin}
            disabled={spinning}
            aria-label="Spin wheel"
            title="Spin wheel"
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-white shadow-md shadow-blue-600/25 transition-all hover:bg-blue-500 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-blue-500"
          >
            <Play className={`h-4 w-4 ${spinning ? 'animate-pulse' : ''}`} />
          </button>
          <button
            type="button"
            onClick={handleResetWheel}
            disabled={spinning || rotation === 0}
            aria-label="Reset wheel angle"
            title="Reset"
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-[#F1F5F9] text-slate-700 transition-colors hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-45 dark:border-slate-700 dark:bg-[#070B14] dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <div className="mt-4 flex flex-col items-center gap-2">
          <button
            type="button"
            onClick={triggerSpin}
            disabled={spinning}
            className="inline-flex min-h-[48px] items-center justify-center gap-2.5 whitespace-nowrap rounded-2xl bg-blue-600 px-8 py-3 text-base font-bold text-white shadow-lg shadow-blue-600/25 transition-all hover:bg-blue-500 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500"
          >
            <RotateCw className={`h-5 w-5 ${spinning ? 'animate-spin' : ''}`} />
            {spinning ? 'Spinning...' : 'Spin the Wheel'}
          </button>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            <span className="font-mono-tabular">{options.length}</span>{' '}
            {options.length === 1 ? 'slice' : 'equal slices'}
            <span aria-hidden="true" className="mx-1.5">·</span>
            <span>5 full rotations</span>
          </p>
        </div>
      )}
    </div>
  );
}
