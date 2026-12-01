import {useEffect, useRef, useState} from 'react';
import {Coins, Play, RotateCcw} from 'lucide-react';
import {pickRandomIndex} from '../logic/randomizer.ts';
import {useToolFullscreen} from './FullscreenContext.tsx';
import {PhilippinePisoCoinSide} from './PhilippinePisoCoin.tsx';

interface CoinFlipModeProps {
  onFlipComplete: (result: string, detail: string) => void;
  onFlipSound: () => void;
}

const FLIP_DURATION_MS = 1400;

export function CoinFlipMode({
  onFlipComplete,
  onFlipSound,
}: CoinFlipModeProps) {
  const isCompact = useToolFullscreen();
  const [rotationY, setRotationY] = useState(0);
  const [flipping, setFlipping] = useState(false);
  const [bouncing, setBouncing] = useState(false);
  const [lastResult, setLastResult] = useState<'heads' | 'tails' | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const flipCoin = () => {
    if (flipping) {
      return;
    }
    const winnerSide: 'heads' | 'tails' = pickRandomIndex(2) === 0 ? 'heads' : 'tails';
    const winnerLabel = winnerSide === 'heads' ? 'Heads' : 'Tails';
    const detailLabel =
      winnerSide === 'heads' ? '1 Piso · José Rizal' : 'BSP · Waling-Waling';

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    onFlipSound();

    if (prefersReduced) {
      setRotationY(winnerSide === 'heads' ? 0 : 180);
      setLastResult(winnerSide);
      onFlipComplete(winnerLabel, detailLabel);
      return;
    }

    const currentParity = Math.round(rotationY / 180) % 2;
    const targetParity = winnerSide === 'heads' ? 0 : 1;
    const extraHalfTurn = currentParity === targetParity ? 0 : 180;
    const nextRotation = rotationY + 1800 + extraHalfTurn;

    setFlipping(true);
    setBouncing(false);
    window.requestAnimationFrame(() => {
      setBouncing(true);
      setRotationY(nextRotation);
    });

    timerRef.current = window.setTimeout(() => {
      setFlipping(false);
      setBouncing(false);
      setLastResult(winnerSide);
      onFlipComplete(winnerLabel, detailLabel);
    }, FLIP_DURATION_MS);
  };

  const resetCoin = () => {
    if (flipping) return;
    setRotationY(0);
    setLastResult(null);
  };

  return (
    <div className="flex flex-col items-center py-6">
      {!isCompact && (
        <div className="mb-2 flex items-center gap-3 text-xs font-semibold text-slate-500 dark:text-slate-400">
          <span>Heads · 1 Piso (Rizal)</span>
          <span aria-hidden="true">·</span>
          <span>Tails · Waling-Waling (BSP)</span>
        </div>
      )}

      {/* 3D Animated 2018 Philippine 1-Piso Coin Stage */}
      <div className="perspective-1000 my-6 flex h-64 w-64 items-center justify-center">
        <div className={`h-56 w-56 ${bouncing ? 'animate-coin-bounce' : ''}`}>
          <div
            className="preserve-3d relative h-full w-full"
            style={{
              transform: `rotateY(${rotationY}deg)`,
              transition: flipping
                ? `transform ${FLIP_DURATION_MS}ms cubic-bezier(0.22, 1, 0.36, 1)`
                : 'transform 300ms ease-out',
            }}
          >
            {/* Heads: 1 Piso Rizal Obverse */}
            <div className="backface-hidden absolute inset-0 rounded-full drop-shadow-2xl">
              <PhilippinePisoCoinSide side="heads" />
            </div>

            {/* Tails: BSP Waling-Waling Reverse */}
            <div className="backface-hidden rotate-y-180 absolute inset-0 rounded-full drop-shadow-2xl">
              <PhilippinePisoCoinSide side="tails" />
            </div>
          </div>
        </div>
      </div>

      {isCompact ? (
        <div className="mt-4 flex flex-col items-center gap-2.5">
          {lastResult && !flipping && (
            <span className="font-mono-tabular text-xs font-extrabold tracking-wider text-blue-600 uppercase dark:text-cyan-300">
              {lastResult}
            </span>
          )}
          <div className="flex items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={flipCoin}
              disabled={flipping}
              aria-label="Flip coin"
              title="Flip"
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-white shadow-md shadow-blue-600/25 transition-all hover:bg-blue-500 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-blue-500"
            >
              <Play className={`h-4 w-4 ${flipping ? 'animate-pulse' : ''}`} />
            </button>
            <button
              type="button"
              onClick={resetCoin}
              disabled={flipping || (lastResult === null && rotationY === 0)}
              aria-label="Reset coin"
              title="Reset"
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-[#F1F5F9] text-slate-700 transition-colors hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-45 dark:border-slate-700 dark:bg-[#070B14] dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-4 flex flex-col items-center gap-3">
          <button
            type="button"
            onClick={flipCoin}
            disabled={flipping}
            className="inline-flex min-h-[48px] items-center justify-center gap-2.5 whitespace-nowrap rounded-2xl bg-blue-600 px-8 py-3 text-base font-bold text-white shadow-lg shadow-blue-600/25 transition-all hover:bg-blue-500 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500"
          >
            <Coins className="h-5 w-5" />
            {flipping ? 'Flipping...' : 'Flip 1-Piso Coin'}
          </button>

          {lastResult && !flipping && (
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              Landed on{' '}
              <span className="text-blue-600 dark:text-cyan-300">
                {lastResult === 'heads'
                  ? 'Heads (1 Piso · José Rizal)'
                  : 'Tails (BSP · Waling-Waling)'}
              </span>
            </p>
          )}
        </div>
      )}
    </div>
  );
}
