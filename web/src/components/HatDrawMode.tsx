import {useEffect, useRef, useState} from 'react';
import {ListChecks, Play, RotateCcw, Sparkles} from 'lucide-react';
import {SLICE_PALETTE, pickRandomIndex} from '../logic/randomizer.ts';
import {useToolFullscreen} from './FullscreenContext.tsx';

interface HatDrawModeProps {
  options: readonly string[];
  onWinnerSelected: (winner: string) => void;
  onTick: () => void;
  onOpenOptions: () => void;
}

export function HatDrawMode({
  options,
  onWinnerSelected,
  onTick,
  onOpenOptions,
}: HatDrawModeProps) {
  const isCompact = useToolFullscreen();
  const [phase, setPhase] = useState<'idle' | 'shaking' | 'emerging' | 'locked'>('idle');
  const [displayIndex, setDisplayIndex] = useState(0);
  const [lockedWinner, setLockedWinner] = useState<string | null>(null);
  const timeoutsRef = useRef<number[]>([]);

  const clearScheduled = () => {
    for (const id of timeoutsRef.current) {
      window.clearTimeout(id);
    }
    timeoutsRef.current = [];
  };

  useEffect(() => {
    return () => clearScheduled();
  }, []);

  useEffect(() => {
    if (options.length > 0 && displayIndex >= options.length) {
      setDisplayIndex(0);
    }
  }, [options.length, displayIndex]);

  const startDraw = () => {
    if (phase === 'shaking' || phase === 'emerging' || options.length === 0) {
      return;
    }

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const finalIdx = pickRandomIndex(options.length);
    const finalWinner = options[finalIdx];

    if (prefersReduced || options.length === 1) {
      setDisplayIndex(finalIdx);
      setLockedWinner(finalWinner);
      setPhase('locked');
      onWinnerSelected(finalWinner);
      return;
    }

    clearScheduled();
    setPhase('shaking');
    setLockedWinner(null);

    // Phase 1 (~1150ms): Hat shakes & mixes slips while cycling candidates
    // Phase 2 (~450ms): Winning slip emerges from the hat brim before locking
    const delays = [55, 65, 80, 95, 115, 135, 165, 200, 240, 350];
    let elapsed = 0;

    delays.forEach((stepDelay, stepIdx) => {
      elapsed += stepDelay;
      const isSecondLast = stepIdx === delays.length - 2;
      const isLast = stepIdx === delays.length - 1;
      const tid = window.setTimeout(() => {
        if (isLast) {
          setDisplayIndex(finalIdx);
          setLockedWinner(finalWinner);
          setPhase('locked');
          onWinnerSelected(finalWinner);
        } else if (isSecondLast) {
          setDisplayIndex(finalIdx);
          setLockedWinner(finalWinner);
          setPhase('emerging');
          onTick();
        } else {
          setDisplayIndex((prev) => {
            const next = pickRandomIndex(options.length);
            return next === prev ? (prev + 1) % options.length : next;
          });
          onTick();
        }
      }, elapsed);
      timeoutsRef.current.push(tid);
    });
  };

  const resetHat = () => {
    clearScheduled();
    setPhase('idle');
    setLockedWinner(null);
    setDisplayIndex(0);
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
      <div className="flex min-h-[360px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 p-8 text-center dark:border-slate-700">
        <p className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
          Add entries to draw from the hat
        </p>
        <p className="mt-2 max-w-sm text-sm text-slate-600 dark:text-slate-400">
          Add options, upload a list, or load a preset in this tool&apos;s Options panel.
        </p>
        <button
          type="button"
          onClick={onOpenOptions}
          className="mt-5 min-h-[44px] whitespace-nowrap rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-500"
        >
          Add Hat Options
        </button>
      </div>
    );
  }

  const currentLabel = lockedWinner ?? options[displayIndex % options.length] ?? options[0];
  const accent = SLICE_PALETTE[displayIndex % SLICE_PALETTE.length];
  const isDrawing = phase === 'shaking' || phase === 'emerging';

  return (
    <div className="flex flex-col items-center py-4">
      <div className="relative flex w-full max-w-md flex-col items-center rounded-3xl border border-slate-200 bg-[#F1F5F9] px-6 pb-8 pt-6 dark:border-slate-800 dark:bg-[#070B14]">
        {/* Drawn Name / Choice Ticket Rising Above the Hat */}
        <div className="relative z-10 flex min-h-[124px] w-full items-center justify-center">
          {phase === 'idle' ? (
            isCompact ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white/80 px-6 py-4 text-center dark:border-slate-700 dark:bg-[#0F172A]/80">
                <span className="font-mono-tabular text-sm font-bold text-slate-500 dark:text-slate-400">
                  {options.length}
                </span>
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white/80 px-6 py-5 text-center dark:border-slate-700 dark:bg-[#0F172A]/80">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  <span className="font-mono-tabular">{options.length}</span> paper slips inside the hat
                </p>
                <p className="font-display mt-1 text-lg font-bold text-slate-800 dark:text-slate-100">
                  Tap below to draw a name
                </p>
              </div>
            )
          ) : (
            <div
              key={`${phase}-${currentLabel}`}
              className={`w-full max-w-xs rounded-2xl border border-slate-200 bg-white px-5 py-5 text-center shadow-lg dark:border-slate-700 dark:bg-[#0F172A] ${
                phase === 'emerging' || phase === 'locked' ? 'animate-ticket-rise' : ''
              }`}
            >
              <span
                className="text-[11px] font-bold tracking-wider"
                style={{color: phase === 'shaking' ? accent.bg : '#38BDF8'}}
              >
                {phase === 'shaking'
                  ? 'MIXING SLIPS...'
                  : phase === 'emerging'
                    ? 'PULLING WINNER...'
                    : 'DRAWN FROM HAT'}
              </span>
              <p className="font-display mt-1.5 text-balance text-2xl font-extrabold tracking-tight text-slate-900 dark:text-slate-50 sm:text-3xl">
                {currentLabel}
              </p>
            </div>
          )}
        </div>

        {/* Animated Top Hat SVG */}
        <div
          className={`relative -mt-3 flex flex-col items-center ${
            phase === 'shaking' ? 'animate-hat-shake' : ''
          }`}
        >
          <svg
            width="210"
            height="136"
            viewBox="0 0 210 136"
            fill="none"
            aria-hidden="true"
            className="drop-shadow-md"
          >
            <ellipse cx="105" cy="34" rx="92" ry="18" className="fill-slate-900 dark:fill-slate-800" />
            <ellipse cx="105" cy="32" rx="58" ry="10" className="fill-slate-950" />
            <path
              d="M48 34 L58 118 C59 125 151 125 152 118 L162 34 Z"
              className="fill-slate-900 dark:fill-slate-800"
            />
            <path
              d="M50 48 C82 55 128 55 160 48 L158 65 C128 72 82 72 52 65 Z"
              fill="#3B82F6"
            />
            <path
              d="M66 68 L72 114"
              stroke="rgba(56,189,248,0.22)"
              strokeWidth="6"
              strokeLinecap="round"
            />
          </svg>
        </div>
      </div>

      {isCompact ? (
        <div className="mt-6 flex items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={startDraw}
            disabled={isDrawing}
            aria-label="Draw from hat"
            title="Draw"
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-white shadow-md shadow-blue-600/25 transition-all hover:bg-blue-500 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-blue-500"
          >
            <Play className={`h-4 w-4 ${isDrawing ? 'animate-pulse' : ''}`} />
          </button>
          <button
            type="button"
            onClick={resetHat}
            disabled={isDrawing || phase === 'idle'}
            aria-label="Reset hat draw"
            title="Reset"
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-[#F1F5F9] text-slate-700 transition-colors hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-45 dark:border-slate-700 dark:bg-[#070B14] dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={startDraw}
          disabled={isDrawing}
          className="mt-7 inline-flex min-h-[48px] items-center justify-center gap-2.5 whitespace-nowrap rounded-2xl bg-blue-600 px-8 py-3 text-base font-bold text-white shadow-lg shadow-blue-600/25 transition-all hover:bg-blue-500 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500"
        >
          <Sparkles className="h-5 w-5" />
          {isDrawing ? 'Drawing from Hat...' : 'Draw from Hat'}
        </button>
      )}
    </div>
  );
}
