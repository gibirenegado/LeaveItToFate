import {useEffect, useRef, useState} from 'react';
import {Dices, Play, RotateCcw} from 'lucide-react';
import {rollDiceValues} from '../logic/randomizer.ts';
import {useToolFullscreen} from './FullscreenContext.tsx';

interface DiceRollerModeProps {
  onResult: (result: string, detail: string) => void;
  onRollSound: () => void;
}

const PIP_LAYOUTS: Record<number, readonly [number, number][]> = {
  1: [[50, 50]],
  2: [
    [28, 28],
    [72, 72],
  ],
  3: [
    [28, 28],
    [50, 50],
    [72, 72],
  ],
  4: [
    [28, 28],
    [72, 28],
    [28, 72],
    [72, 72],
  ],
  5: [
    [28, 28],
    [72, 28],
    [50, 50],
    [28, 72],
    [72, 72],
  ],
  6: [
    [28, 26],
    [72, 26],
    [28, 50],
    [72, 50],
    [28, 74],
    [72, 74],
  ],
};

function DieFace({value, rolling}: {value: number; rolling: boolean}) {
  const pips = PIP_LAYOUTS[value] ?? PIP_LAYOUTS[1];
  return (
    <div
      className={`relative h-24 w-24 rounded-2xl border-2 bg-white shadow-md transition-colors dark:bg-[#0F172A] sm:h-28 sm:w-28 ${
        rolling
          ? 'animate-dice-wobble border-cyan-400 shadow-lg shadow-cyan-500/15'
          : 'border-slate-200 dark:border-slate-700'
      }`}
      aria-label={`Die showing ${value}`}
    >
      <svg viewBox="0 0 100 100" className="h-full w-full">
        {pips.map(([cx, cy], idx) => (
          <circle
            key={idx}
            cx={cx}
            cy={cy}
            r="9"
            className="fill-slate-900 dark:fill-cyan-300"
          />
        ))}
      </svg>
    </div>
  );
}

export function DiceRollerMode({onResult, onRollSound}: DiceRollerModeProps) {
  const isCompact = useToolFullscreen();
  const [diceCount, setDiceCount] = useState(2);
  const [diceValues, setDiceValues] = useState<number[]>([4, 6]);
  const [rolling, setRolling] = useState(false);
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  };

  useEffect(() => {
    return () => clearTimers();
  }, []);

  const handleDiceCountChange = (count: number) => {
    if (rolling) return;
    setDiceCount(count);
    setDiceValues((prev) => {
      if (prev.length === count) {
        return prev;
      }
      if (prev.length > count) {
        return prev.slice(0, count);
      }
      return [...prev, ...Array.from({length: count - prev.length}, () => 1)];
    });
  };

  const rollDice = () => {
    if (rolling) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const finalDice = rollDiceValues(diceCount, 6);
    const sum = finalDice.reduce((acc, n) => acc + n, 0);
    const detail = diceCount === 1 ? '1 die' : `${diceCount} dice (${finalDice.join(' + ')})`;
    onRollSound();

    if (prefersReduced) {
      setDiceValues(finalDice);
      onResult(String(sum), detail);
      return;
    }

    clearTimers();
    setRolling(true);

    const stepDelays = [65, 65, 75, 85, 95, 115, 140, 175, 210];
    let elapsed = 0;

    stepDelays.forEach((stepMs, idx) => {
      elapsed += stepMs;
      const isLast = idx === stepDelays.length - 1;
      const tid = window.setTimeout(() => {
        if (isLast) {
          setDiceValues(finalDice);
          setRolling(false);
          onResult(String(sum), detail);
        } else {
          setDiceValues(rollDiceValues(diceCount, 6));
          if (idx % 2 === 0) {
            onRollSound();
          }
        }
      }, elapsed);
      timersRef.current.push(tid);
    });
  };

  const diceSum = diceValues.reduce((acc, v) => acc + v, 0);

  const resetDice = () => {
    if (rolling) return;
    setDiceValues(Array.from({length: diceCount}, () => 1));
  };

  return (
    <div className="flex flex-col items-center py-4">
      <div className="flex items-center gap-2">
        {!isCompact && (
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Dice count
          </span>
        )}
        <div className="inline-flex rounded-xl border border-slate-200 bg-[#F1F5F9] p-1 dark:border-slate-800 dark:bg-[#070B14]">
          {[1, 2, 3, 4].map((count) => (
            <button
              key={count}
              type="button"
              disabled={rolling}
              onClick={() => handleDiceCountChange(count)}
              className={`rounded-lg px-2.5 text-xs font-semibold transition-colors ${
                isCompact ? 'min-h-[32px] min-w-[32px]' : 'min-h-[38px] min-w-[38px]'
              } ${
                diceCount === count
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-[#0F172A] dark:text-slate-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              {count}
            </button>
          ))}
        </div>
      </div>

      <div className="my-8 flex flex-wrap items-center justify-center gap-4">
        {diceValues.map((val, idx) => (
          <DieFace key={idx} value={val} rolling={rolling} />
        ))}
      </div>

      {isCompact ? (
        <div className="flex flex-col items-center gap-3">
          <span className="font-mono-tabular text-lg font-extrabold text-slate-900 dark:text-cyan-300">
            {rolling ? '...' : diceSum}
          </span>
          <div className="flex items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={rollDice}
              disabled={rolling}
              aria-label="Roll dice"
              title="Roll"
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-white shadow-md shadow-blue-600/25 transition-all hover:bg-blue-500 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-blue-500"
            >
              <Play className={`h-4 w-4 ${rolling ? 'animate-pulse' : ''}`} />
            </button>
            <button
              type="button"
              onClick={resetDice}
              disabled={rolling}
              aria-label="Reset dice"
              title="Reset"
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-[#F1F5F9] text-slate-700 transition-colors hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-45 dark:border-slate-700 dark:bg-[#070B14] dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        </div>
      ) : (
        <>
          <p className="mb-5 text-sm text-slate-600 dark:text-slate-300">
            {rolling ? (
              <span className="font-semibold text-blue-600 dark:text-cyan-300">Rolling dice...</span>
            ) : (
              <>
                Total:{' '}
                <span className="font-mono-tabular text-lg font-bold text-slate-900 dark:text-slate-50">
                  {diceSum}
                </span>
              </>
            )}
          </p>

          <button
            type="button"
            onClick={rollDice}
            disabled={rolling}
            className="inline-flex min-h-[48px] items-center justify-center gap-2.5 whitespace-nowrap rounded-2xl bg-blue-600 px-8 py-3 text-base font-bold text-white shadow-lg shadow-blue-600/25 transition-all hover:bg-blue-500 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500"
          >
            <Dices className="h-5 w-5" />
            {rolling ? 'Rolling...' : diceCount === 1 ? 'Roll Die' : `Roll ${diceCount} Dice`}
          </button>
        </>
      )}
    </div>
  );
}
