import {useEffect, useRef, useState, type PointerEvent} from 'react';
import {Hand, Minus, Play, Plus, RefreshCw, RotateCcw, Shuffle, Sparkles} from 'lucide-react';
import {
  SLICE_PALETTE,
  generateScatteredSpots,
  generateSpotlightSequence,
  pickRandomIndex,
  type FingerSpotCoord,
} from '../logic/randomizer.ts';
import {useToolFullscreen} from './FullscreenContext.tsx';

interface FingerChooserModeProps {
  onTick: () => void;
  onWinnerPicked: (winnerLabel: string, detail: string) => void;
}

type ChooserPhase = 'placing' | 'ready' | 'roulette' | 'winner';

const QUICK_COUNTS = [2, 3, 4, 5, 6, 8, 10] as const;

export function FingerChooserMode({onTick, onWinnerPicked}: FingerChooserModeProps) {
  const isCompact = useToolFullscreen();
  const [playerCount, setPlayerCount] = useState(4);
  const [spots, setSpots] = useState<FingerSpotCoord[]>([]);
  const [phase, setPhase] = useState<ChooserPhase>('placing');
  const [litIndex, setLitIndex] = useState<number | null>(null);
  const [winnerIndex, setWinnerIndex] = useState<number | null>(null);

  const padRef = useRef<HTMLDivElement | null>(null);
  const timersRef = useRef<number[]>([]);
  const playerCountRef = useRef(playerCount);
  playerCountRef.current = playerCount;

  const clearTimers = () => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  };

  useEffect(() => {
    return () => clearTimers();
  }, []);

  const resetAll = (nextCount: number = playerCount) => {
    clearTimers();
    setPlayerCount(nextCount);
    setSpots([]);
    setPhase('placing');
    setLitIndex(null);
    setWinnerIndex(null);
  };

  const startSpotlight = (activeSpots: readonly FingerSpotCoord[]) => {
    if (activeSpots.length < 2) {
      return;
    }
    clearTimers();
    const count = activeSpots.length;
    const chosenWinner = pickRandomIndex(count);
    const totalHops = Math.max(16, Math.min(26, count * 4 + 6));
    const sequence = generateSpotlightSequence(count, chosenWinner, totalHops);

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setLitIndex(chosenWinner);
      setWinnerIndex(chosenWinner);
      setPhase('winner');
      onWinnerPicked(`Player ${chosenWinner + 1}`, `${count} players`);
      return;
    }

    setPhase('roulette');
    setWinnerIndex(null);

    let elapsed = 0;
    sequence.forEach((spotIdx, stepIdx) => {
      const progress = stepIdx / Math.max(1, sequence.length - 1);
      const stepDelay = Math.round(70 + Math.pow(progress, 2.2) * 290);
      elapsed += stepIdx === 0 ? 40 : stepDelay;

      const timerId = window.setTimeout(() => {
        setLitIndex(spotIdx);
        onTick();
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
          navigator.vibrate(stepIdx === sequence.length - 1 ? [30, 40, 50] : 10);
        }

        if (stepIdx === sequence.length - 1) {
          setWinnerIndex(chosenWinner);
          setPhase('winner');
          onWinnerPicked(`Player ${chosenWinner + 1}`, `${count} players`);
        }
      }, elapsed);

      timersRef.current.push(timerId);
    });
  };

  const handlePadPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (phase !== 'placing' || spots.length >= playerCount) {
      return;
    }
    const pad = padRef.current;
    if (!pad) return;
    const rect = pad.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const rawX = ((e.clientX - rect.left) / rect.width) * 100;
    const rawY = ((e.clientY - rect.top) / rect.height) * 100;
    const xPct = Math.min(92, Math.max(8, Number(rawX.toFixed(1))));
    const yPct = Math.min(88, Math.max(12, Number(rawY.toFixed(1))));

    const nextSpots = [...spots, {xPct, yPct}];
    setSpots(nextSpots);
    onTick();
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(14);
    }

    if (nextSpots.length >= playerCount) {
      setPhase('ready');
      const autoTimer = window.setTimeout(() => {
        startSpotlight(nextSpots);
      }, 650);
      timersRef.current.push(autoTimer);
    }
  };

  const handleScatterRandomly = () => {
    clearTimers();
    const scattered = generateScatteredSpots(playerCount);
    setSpots(scattered);
    setLitIndex(null);
    setWinnerIndex(null);
    setPhase('ready');
    onTick();
  };

  const handleCountChange = (nextCount: number) => {
    const clamped = Math.min(10, Math.max(2, nextCount));
    resetAll(clamped);
  };

  const remaining = Math.max(0, playerCount - spots.length);
  const litSpot = litIndex !== null ? spots[litIndex] : null;

  return (
    <div className="flex flex-col gap-5">
      {/* Player Count Controls */}
      <div className={`flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-slate-200 bg-[#F1F5F9] dark:border-slate-800 dark:bg-[#070B14] ${isCompact ? 'p-2' : 'p-3'}`}>
        <div className="flex items-center gap-2.5">
          {!isCompact && (
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Players
            </span>
          )}
          <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-700 dark:bg-[#0F172A]">
            <button
              type="button"
              disabled={phase === 'roulette' || playerCount <= 2}
              onClick={() => handleCountChange(playerCount - 1)}
              aria-label="Decrease player count"
              className={`flex items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:text-slate-200 dark:hover:bg-slate-800 ${isCompact ? 'h-8 w-8' : 'h-9 w-9'}`}
            >
              <Minus className="h-4 w-4" />
            </button>
            <span className="min-w-[2.2rem] text-center font-mono-tabular text-sm font-extrabold text-slate-900 dark:text-cyan-300">
              {playerCount}
            </span>
            <button
              type="button"
              disabled={phase === 'roulette' || playerCount >= 10}
              onClick={() => handleCountChange(playerCount + 1)}
              aria-label="Increase player count"
              className={`flex items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:text-slate-200 dark:hover:bg-slate-800 ${isCompact ? 'h-8 w-8' : 'h-9 w-9'}`}
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1">
          {QUICK_COUNTS.map((cnt) => (
            <button
              key={cnt}
              type="button"
              disabled={phase === 'roulette'}
              onClick={() => handleCountChange(cnt)}
              className={`rounded-lg px-2 font-mono-tabular text-xs font-bold transition-colors disabled:opacity-50 ${
                isCompact ? 'min-h-[30px] min-w-[30px]' : 'min-h-[34px] min-w-[34px]'
              } ${
                playerCount === cnt
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-white dark:text-slate-400 dark:hover:bg-slate-800'
              }`}
            >
              {cnt}
            </button>
          ))}
        </div>
      </div>

      {/* Interactive Multi-Finger Touch / Placement Pad */}
      <div
        ref={padRef}
        onPointerDown={handlePadPointerDown}
        role="application"
        aria-label="Finger placement arena"
        className="relative min-h-[360px] w-full touch-none select-none overflow-hidden rounded-3xl border-2 border-slate-800 bg-[#060A14] shadow-inner sm:min-h-[440px]"
      >
        {/* Subtle Coordinate Grid Lines */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'radial-gradient(circle at center, rgba(34,211,238,0.35) 1px, transparent 1px)',
            backgroundSize: '28px 28px',
          }}
        />

        {/* Animated Spotlight Beam from Center to Lit Finger */}
        {litSpot && (phase === 'roulette' || phase === 'winner') && (
          <svg
            aria-hidden="true"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 h-full w-full"
          >
            <line
              x1="50"
              y1="50"
              x2={litSpot.xPct}
              y2={litSpot.yPct}
              stroke={phase === 'winner' ? '#FACC15' : '#22D3EE'}
              strokeWidth="0.9"
              strokeDasharray="2 1.5"
              opacity={phase === 'winner' ? 0.9 : 0.65}
            />
          </svg>
        )}

        {/* Center Prompt */}
        {!isCompact && (
          <div className="pointer-events-none absolute inset-x-4 top-4 z-10 text-center">
            <p className="inline-block rounded-xl bg-slate-900/85 px-3.5 py-1.5 text-xs font-semibold text-slate-200 backdrop-blur-xs">
              {phase === 'placing' &&
                `Tap anywhere on the pad to place Player ${spots.length + 1} (${remaining} left)`}
              {phase === 'ready' && `All ${playerCount} spots ready — launch the spotlight!`}
              {phase === 'roulette' && 'Spotlight jumping between fingers...'}
              {phase === 'winner' &&
                winnerIndex !== null &&
                `Player ${winnerIndex + 1} is chosen!`}
            </p>
          </div>
        )}

        {/* Empty Center Hint Icon */}
        {spots.length === 0 && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 px-6 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full border border-cyan-500/30 bg-cyan-500/10 text-cyan-300">
              <Hand className="h-7 w-7" />
            </div>
            {!isCompact && (
              <>
                <p className="text-sm font-bold text-slate-200">
                  Each player places a finger at any random spot here
                </p>
                <p className="max-w-xs text-xs text-slate-400">
                  Tap {playerCount} spots directly on the screen, or tap Scatter Randomly below.
                </p>
              </>
            )}
          </div>
        )}

        {/* Finger Nodes */}
        {spots.map((spot, idx) => {
          const color = SLICE_PALETTE[idx % SLICE_PALETTE.length].bg;
          const isLit = litIndex === idx;
          const isWinner = phase === 'winner' && winnerIndex === idx;
          const isDimmed = phase === 'winner' && winnerIndex !== idx;

          return (
            <div
              key={idx}
              style={{left: `${spot.xPct}%`, top: `${spot.yPct}%`}}
              className={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 transition-all duration-150 ${
                isDimmed ? 'scale-90 opacity-25' : 'opacity-100'
              }`}
            >
              {/* Traveling Spotlight Halo */}
              {(isLit || isWinner) && (
                <div
                  className={`absolute -inset-4 rounded-full blur-md transition-all ${
                    isWinner
                      ? 'animate-ping bg-amber-400/60'
                      : 'bg-cyan-400/55'
                  }`}
                />
              )}

              <div
                className={`relative flex h-16 w-16 flex-col items-center justify-center rounded-full border-4 text-white shadow-xl transition-transform duration-150 sm:h-20 sm:w-20 ${
                  isWinner
                    ? 'scale-125 border-amber-300 ring-4 ring-amber-400/50'
                    : isLit
                      ? 'scale-115 border-cyan-300 ring-4 ring-cyan-400/40'
                      : 'border-white/75'
                }`}
                style={{backgroundColor: color}}
              >
                <span className="font-display text-sm font-extrabold sm:text-base">
                  P{idx + 1}
                </span>
                {isWinner && (
                  <span className="font-mono-tabular text-[9px] font-extrabold tracking-wider text-amber-200">
                    WINNER
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Action Controls */}
      {isCompact ? (
        <div className="flex items-center justify-center gap-2.5">
          <button
            type="button"
            disabled={phase === 'roulette' || spots.length < 2}
            onClick={() => startSpotlight(spots)}
            aria-label="Start spotlight"
            title="Start"
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-white shadow-md shadow-blue-600/20 transition-all hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Play className={`h-4 w-4 ${phase === 'roulette' ? 'animate-pulse' : ''}`} />
          </button>
          <button
            type="button"
            disabled={phase === 'roulette'}
            onClick={handleScatterRandomly}
            aria-label="Scatter players randomly"
            title="Shuffle spots"
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:bg-[#0F172A] dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Shuffle className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
          </button>
          <button
            type="button"
            disabled={phase === 'roulette' || spots.length === 0}
            onClick={() => resetAll(playerCount)}
            aria-label="Reset spots"
            title="Reset"
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-[#F1F5F9] text-slate-700 transition-colors hover:bg-slate-200 disabled:opacity-45 dark:border-slate-700 dark:bg-[#070B14] dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={phase === 'roulette' || spots.length < 2}
              onClick={() => startSpotlight(spots)}
              className="inline-flex min-h-[46px] items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition-all hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Sparkles className="h-4 w-4" />
              {phase === 'winner' ? 'Spin Light Again' : 'Start Spotlight'}
            </button>

            <button
              type="button"
              disabled={phase === 'roulette'}
              onClick={handleScatterRandomly}
              className="inline-flex min-h-[46px] items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:bg-[#0F172A] dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Shuffle className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
              Scatter Randomly
            </button>
          </div>

          <button
            type="button"
            disabled={phase === 'roulette' || spots.length === 0}
            onClick={() => resetAll(playerCount)}
            className="inline-flex min-h-[46px] items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Clear Spots
          </button>
        </div>
      )}
    </div>
  );
}
