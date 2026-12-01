import {useEffect, useMemo, useRef, useState, type FormEvent} from 'react';
import {Flag, ListChecks, Play, Plus, RotateCcw, Trophy} from 'lucide-react';
import {
  SLICE_PALETTE,
  rankHorseIndices,
  stepHorseProgress,
  validateOptionInput,
} from '../logic/randomizer.ts';
import {useToolFullscreen} from './FullscreenContext.tsx';

interface HorseRaceModeProps {
  options: readonly string[];
  onQuickAdd: (name: string) => void;
  onGallopTick: () => void;
  onWinnerSelected: (winner: string) => void;
  onOpenOptions: () => void;
}

type RacePhase = 'IDLE' | 'COUNTDOWN' | 'RACING' | 'FINISHED';

const FINISH_LINE = 100;

function TopViewHorseIcon({color}: {color: string}) {
  return (
    <svg width="42" height="24" viewBox="0 0 48 28" fill="none" aria-hidden="true">
      {/* Tail */}
      <path d="M2 14 C6 11, 8 17, 11 14" stroke={color} strokeWidth="3" strokeLinecap="round" />
      {/* Body */}
      <ellipse cx="22" cy="14" rx="12" ry="7" fill={color} />
      {/* Saddle */}
      <rect x="17" y="9" width="8" height="10" rx="3" fill="#0F172A" stroke="#F8FAFC" strokeWidth="1.2" />
      {/* Jockey helmet */}
      <circle cx="21" cy="14" r="3" fill="#F8FAFC" />
      {/* Neck & Head */}
      <path d="M31 11 L43 12.5 L45 14 L43 15.5 L31 17 Z" fill={color} />
      {/* Mane & Ears */}
      <circle cx="37" cy="10.5" r="1.3" fill="#0F172A" />
      <circle cx="37" cy="17.5" r="1.3" fill="#0F172A" />
    </svg>
  );
}

export function HorseRaceMode({
  options,
  onQuickAdd,
  onGallopTick,
  onWinnerSelected,
  onOpenOptions,
}: HorseRaceModeProps) {
  const isCompact = useToolFullscreen();
  const racers = useMemo(() => options.slice(0, 12), [options]);
  const [phase, setPhase] = useState<RacePhase>('IDLE');
  const [countdown, setCountdown] = useState(3);
  const [positions, setPositions] = useState<number[]>(() => racers.map(() => 0));
  const [winnerIndex, setWinnerIndex] = useState<number | null>(null);
  const [quickName, setQuickName] = useState('');
  const [quickError, setQuickError] = useState<string | null>(null);

  const raceIntervalRef = useRef<number | null>(null);
  const countdownTimerRef = useRef<number | null>(null);
  const tickCountRef = useRef(0);
  const racersRef = useRef(racers);
  racersRef.current = racers;

  const clearTimers = () => {
    if (raceIntervalRef.current !== null) {
      window.clearInterval(raceIntervalRef.current);
      raceIntervalRef.current = null;
    }
    if (countdownTimerRef.current !== null) {
      window.clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearTimers();
  }, []);

  useEffect(() => {
    if (phase === 'IDLE') {
      setPositions(racers.map(() => 0));
      setWinnerIndex(null);
    }
  }, [racers, phase]);

  const beginLiveRace = (count: number) => {
    clearTimers();
    setPhase('RACING');
    tickCountRef.current = 0;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      let current = new Array<number>(count).fill(0);
      while (current.every((p) => p < FINISH_LINE)) {
        current = stepHorseProgress(current, FINISH_LINE);
      }
      const ranked = rankHorseIndices(current);
      setPositions(current);
      setWinnerIndex(ranked[0]);
      setPhase('FINISHED');
      const winName = racersRef.current[ranked[0]];
      if (winName) {
        onWinnerSelected(winName);
      }
      return;
    }

    let current = new Array<number>(count).fill(0);
    setPositions(current);

    raceIntervalRef.current = window.setInterval(() => {
      tickCountRef.current += 1;
      current = stepHorseProgress(current, FINISH_LINE);
      setPositions(current);

      if (tickCountRef.current % 2 === 0) {
        onGallopTick();
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
          navigator.vibrate(10);
        }
      }

      if (current.some((pos) => pos >= FINISH_LINE)) {
        clearTimers();
        const ranked = rankHorseIndices(current);
        const firstIdx = ranked[0];
        setWinnerIndex(firstIdx);
        setPhase('FINISHED');
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
          navigator.vibrate([25, 45, 35]);
        }
        const winName = racersRef.current[firstIdx];
        if (winName) {
          onWinnerSelected(winName);
        }
      }
    }, 100);
  };

  const handleStartRace = () => {
    if (racers.length < 2 || phase === 'COUNTDOWN' || phase === 'RACING') {
      return;
    }
    clearTimers();
    setWinnerIndex(null);
    setPositions(racers.map(() => 0));

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      beginLiveRace(racers.length);
      return;
    }

    setPhase('COUNTDOWN');
    setCountdown(3);
    onGallopTick();

    let remaining = 3;
    countdownTimerRef.current = window.setInterval(() => {
      remaining -= 1;
      if (remaining > 0) {
        setCountdown(remaining);
        onGallopTick();
      } else {
        if (countdownTimerRef.current !== null) {
          window.clearInterval(countdownTimerRef.current);
          countdownTimerRef.current = null;
        }
        beginLiveRace(racers.length);
      }
    }, 750);
  };

  const handleReset = () => {
    clearTimers();
    setPhase('IDLE');
    setWinnerIndex(null);
    setPositions(racers.map(() => 0));
  };

  const handleQuickAdd = (event: FormEvent) => {
    event.preventDefault();
    const res = validateOptionInput(quickName, options);
    if (!res.ok) {
      setQuickError(res.error);
      return;
    }
    setQuickError(null);
    onQuickAdd(res.value);
    setQuickName('');
  };

  const rankedIndices = useMemo(() => rankHorseIndices(positions), [positions]);

  if (racers.length < 2) {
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
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-[#F1F5F9] px-6 py-12 text-center dark:border-slate-700 dark:bg-[#070B14]">
        <p className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
          Add at least 2 racers to start
        </p>
        <p className="mt-1.5 max-w-sm text-sm text-slate-600 dark:text-slate-400">
          Horse Race uses your Shared Options List (2–12 lanes). Add names below or open your list.
        </p>
        <form onSubmit={handleQuickAdd} className="mt-5 flex w-full max-w-sm gap-2">
          <input
            type="text"
            value={quickName}
            onChange={(e) => {
              setQuickName(e.target.value);
              if (quickError) setQuickError(null);
            }}
            placeholder="Add racer name..."
            aria-label="Add racer name"
            className="min-h-[44px] flex-1 rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-900 dark:border-slate-700 dark:bg-[#0F172A] dark:text-slate-100"
          />
          <button
            type="submit"
            className="min-h-[44px] whitespace-nowrap rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white hover:bg-blue-500"
          >
            Add
          </button>
        </form>
        {quickError && (
          <p className="mt-2 text-xs font-medium text-rose-600 dark:text-rose-400">{quickError}</p>
        )}
        <button
          type="button"
          onClick={onOpenOptions}
          className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"
        >
          <ListChecks className="h-4 w-4" />
          Manage Shared List
        </button>
      </div>
    );
  }

  const topThree = rankedIndices.slice(0, 3);

  return (
    <div className="flex flex-col gap-5">
      {/* Live Standings Strip (full mode) */}
      {!isCompact && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-[#F1F5F9] px-4 py-3 dark:border-slate-800 dark:bg-[#070B14]">
          <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-600 dark:text-slate-300">
            {topThree.map((idx, place) => {
              const medal = place === 0 ? '1st' : place === 1 ? '2nd' : '3rd';
              const color = SLICE_PALETTE[idx % SLICE_PALETTE.length].bg;
              return (
                <div key={idx} className="flex items-center gap-2">
                  <span
                    className="inline-block h-2.5 w-2.5 rounded-full"
                    style={{backgroundColor: color}}
                  />
                  <span className="font-mono-tabular text-slate-500 dark:text-slate-400">{medal}</span>
                  <span className="max-w-[120px] truncate font-bold text-slate-900 dark:text-slate-100">
                    {racers[idx] ?? `Lane ${idx + 1}`}
                  </span>
                </div>
              );
            })}
          </div>

          <span className="font-mono-tabular text-xs font-semibold text-slate-500 dark:text-slate-400">
            {racers.length} lanes{options.length > 12 ? ' (max 12)' : ''}
          </span>
        </div>
      )}

      {/* Photo Finish Banner */}
      {phase === 'FINISHED' && winnerIndex !== null && !isCompact && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-cyan-400/50 bg-blue-600/10 px-4 py-3 text-slate-900 dark:bg-cyan-500/10 dark:text-slate-100"
        >
          <div className="flex items-center gap-2.5">
            <Trophy className="h-5 w-5 text-blue-600 dark:text-cyan-300" />
            <div>
              <p className="text-xs font-semibold text-blue-700 dark:text-cyan-300">
                Photo Finish
              </p>
              <p className="font-display text-base font-extrabold">
                Lane {winnerIndex + 1} · {racers[winnerIndex]} wins!
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 dark:text-cyan-300">
            <Flag className="h-4 w-4" />
            Crossed Finish
          </span>
        </div>
      )}

      {/* Top-Down Racetrack */}
      <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-[#0D3B26] p-3 shadow-inner dark:border-slate-800 sm:p-4">
        {/* Countdown Overlay */}
        {phase === 'COUNTDOWN' && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-slate-950/65 backdrop-blur-[2px]">
            <span className="text-xs font-bold uppercase tracking-widest text-cyan-300">
              Gates Opening
            </span>
            <span className="font-display mt-1 text-6xl font-extrabold text-white">
              {countdown}
            </span>
          </div>
        )}

        {/* Finish Line Checkered Column */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-3 right-3 top-3 z-0 w-3 rounded-sm opacity-90 sm:right-4"
          style={{
            backgroundImage:
              'repeating-conic-gradient(#FFFFFF 0% 25%, #0F172A 0% 50%)',
            backgroundSize: '8px 8px',
          }}
        />

        <div className="relative z-10 flex flex-col divide-y divide-emerald-200/20">
          {racers.map((name, idx) => {
            const color = SLICE_PALETTE[idx % SLICE_PALETTE.length].bg;
            const rawProgress = positions[idx] ?? 0;
            const clampedPct = Math.min(100, Math.max(0, rawProgress));
            const isWinner = winnerIndex === idx;

            return (
              <div
                key={`${name}-${idx}`}
                className={`relative flex h-12 items-center gap-3 px-1.5 ${
                  isWinner ? 'bg-white/10' : ''
                }`}
              >
                {/* Lane Number & Label */}
                <div className="flex w-28 shrink-0 items-center gap-2 sm:w-36">
                  <span
                    className="font-mono-tabular flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[11px] font-extrabold text-white"
                    style={{backgroundColor: color}}
                  >
                    {idx + 1}
                  </span>
                  <span className="truncate text-xs font-bold text-white/95">
                    {name}
                  </span>
                </div>

                {/* Running Track Strip */}
                <div className="relative mr-4 flex-1 border-b border-dashed border-emerald-200/25 py-3">
                  <div
                    className="absolute top-1/2 -translate-y-1/2 transition-[left] duration-100 ease-linear"
                    style={{
                      left: `calc(${clampedPct}% - ${(clampedPct / 100) * 42}px)`,
                    }}
                  >
                    <TopViewHorseIcon color={color} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Controls & Inline Quick-Add */}
      {isCompact ? (
        <div className="flex items-center justify-center gap-2.5">
          <button
            type="button"
            disabled={phase === 'COUNTDOWN' || phase === 'RACING'}
            onClick={handleStartRace}
            aria-label="Start horse race"
            title="Start"
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-white shadow-md shadow-blue-600/20 transition-all hover:bg-blue-500 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Play className={`h-4 w-4 ${phase === 'RACING' || phase === 'COUNTDOWN' ? 'animate-pulse' : ''}`} />
          </button>
          <button
            type="button"
            disabled={phase === 'IDLE' || phase === 'COUNTDOWN' || phase === 'RACING'}
            onClick={handleReset}
            aria-label="Reset horse race"
            title="Reset"
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-[#F1F5F9] text-slate-700 transition-colors hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-45 dark:border-slate-700 dark:bg-[#070B14] dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={phase === 'COUNTDOWN' || phase === 'RACING'}
                onClick={handleStartRace}
                className="inline-flex min-h-[46px] items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition-all hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Play className="h-4 w-4" />
                {phase === 'COUNTDOWN'
                  ? `Starting in ${countdown}...`
                  : phase === 'RACING'
                    ? 'Racing...'
                    : phase === 'FINISHED'
                      ? 'Race Again'
                      : 'Start Race'}
              </button>

              {phase !== 'IDLE' && phase !== 'RACING' && phase !== 'COUNTDOWN' && (
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex min-h-[46px] items-center gap-2 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#070B14] dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <RotateCcw className="h-4 w-4" />
                  Reset Gates
                </button>
              )}
            </div>

            <form onSubmit={handleQuickAdd} className="flex items-center gap-2">
              <input
                type="text"
                value={quickName}
                onChange={(e) => {
                  setQuickName(e.target.value);
                  if (quickError) setQuickError(null);
                }}
                placeholder="Quick add racer..."
                aria-label="Quick add racer"
                maxLength={80}
                className="min-h-[42px] w-40 rounded-xl border border-slate-200 bg-[#F1F5F9] px-3 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#070B14] dark:text-slate-100 sm:w-48"
              />
              <button
                type="submit"
                aria-label="Add racer"
                className="inline-flex min-h-[42px] items-center gap-1 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#0F172A] dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Plus className="h-3.5 w-3.5" />
                Add
              </button>
            </form>
          </div>
          {quickError && (
            <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
              {quickError}
            </p>
          )}
        </>
      )}
    </div>
  );
}
