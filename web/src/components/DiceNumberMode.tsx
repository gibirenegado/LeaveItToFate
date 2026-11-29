import {useEffect, useRef, useState} from 'react';
import {Dices, Hash} from 'lucide-react';
import {
  randomIntInRange,
  rollDiceValues,
  validateRange,
} from '../logic/randomizer.ts';

interface DiceNumberModeProps {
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

export function DiceNumberMode({onResult, onRollSound}: DiceNumberModeProps) {
  const [subMode, setSubMode] = useState<'dice' | 'range'>('dice');
  const [diceCount, setDiceCount] = useState(2);
  const [diceValues, setDiceValues] = useState<number[]>([4, 6]);
  const [minInput, setMinInput] = useState('1');
  const [maxInput, setMaxInput] = useState('100');
  const [rangeValue, setRangeValue] = useState<number | null>(null);
  const [rangeError, setRangeError] = useState<string | null>(null);
  const [rolling, setRolling] = useState(false);
  const timersRef = useRef<number[]>([]);
  const intervalRef = useRef<number | null>(null);

  const clearTimers = () => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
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

  const rollAction = () => {
    if (rolling) {
      return;
    }

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (subMode === 'dice') {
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

      // Rapidly roll through changing random dice faces before stopping on finalDice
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
      return;
    }

    const validation = validateRange(minInput, maxInput);
    if (!validation.ok) {
      setRangeError(validation.error);
      return;
    }
    setRangeError(null);
    const {min, max} = validation.value;
    const picked = randomIntInRange(min, max);
    onRollSound();

    if (prefersReduced) {
      setRangeValue(picked);
      onResult(String(picked), `Range ${min} to ${max}`);
      return;
    }

    clearTimers();
    setRolling(true);

    // Cycle rapidly every 35ms for ~820ms, then decelerate on final 3 steps before locking
    intervalRef.current = window.setInterval(() => {
      setRangeValue(randomIntInRange(min, max));
    }, 35);

    const stopFastTid = window.setTimeout(() => {
      if (intervalRef.current !== null) {
        window.clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      setRangeValue(randomIntInRange(min, max));
      onRollSound();

      const t1 = window.setTimeout(() => {
        setRangeValue(randomIntInRange(min, max));
      }, 95);
      const t2 = window.setTimeout(() => {
        setRangeValue(picked);
        setRolling(false);
        onResult(String(picked), `Range ${min} to ${max}`);
      }, 210);
      timersRef.current.push(t1, t2);
    }, 820);
    timersRef.current.push(stopFastTid);
  };

  const diceSum = diceValues.reduce((acc, v) => acc + v, 0);

  return (
    <div className="flex flex-col items-center py-4">
      <div
        role="tablist"
        aria-label="Dice or Number Range"
        className="inline-flex rounded-xl border border-slate-200 bg-[#F1F5F9] p-1 dark:border-slate-800 dark:bg-[#070B14]"
      >
        <button
          type="button"
          role="tab"
          aria-selected={subMode === 'dice'}
          disabled={rolling}
          onClick={() => {
            setSubMode('dice');
            setRangeError(null);
          }}
          className={`inline-flex min-h-[40px] items-center gap-2 whitespace-nowrap rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
            subMode === 'dice'
              ? 'bg-white text-slate-900 shadow-sm dark:bg-[#0F172A] dark:text-slate-100'
              : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
          }`}
        >
          <Dices className="h-4 w-4" />
          Visual Dice (1–6)
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subMode === 'range'}
          disabled={rolling}
          onClick={() => setSubMode('range')}
          className={`inline-flex min-h-[40px] items-center gap-2 whitespace-nowrap rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
            subMode === 'range'
              ? 'bg-white text-slate-900 shadow-sm dark:bg-[#0F172A] dark:text-slate-100'
              : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
          }`}
        >
          <Hash className="h-4 w-4" />
          Custom Number Range
        </button>
      </div>

      {subMode === 'dice' ? (
        <div className="mt-6 flex w-full flex-col items-center">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Dice count
            </span>
            <div className="inline-flex rounded-xl border border-slate-200 bg-[#F1F5F9] p-1 dark:border-slate-800 dark:bg-[#070B14]">
              {[1, 2, 3, 4].map((count) => (
                <button
                  key={count}
                  type="button"
                  disabled={rolling}
                  onClick={() => handleDiceCountChange(count)}
                  className={`min-h-[36px] min-w-[36px] rounded-lg px-2.5 text-xs font-semibold transition-colors ${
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
        </div>
      ) : (
        <div className="mt-6 flex w-full max-w-md flex-col items-center">
          <div className="grid w-full grid-cols-2 gap-3">
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400">
                Minimum
              </span>
              <input
                type="number"
                value={minInput}
                disabled={rolling}
                onChange={(e) => {
                  setMinInput(e.target.value);
                  setRangeError(null);
                }}
                className="font-mono-tabular min-h-[44px] w-full rounded-xl border border-slate-200 bg-[#F1F5F9] px-3.5 text-base font-semibold text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#070B14] dark:text-slate-100"
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400">
                Maximum
              </span>
              <input
                type="number"
                value={maxInput}
                disabled={rolling}
                onChange={(e) => {
                  setMaxInput(e.target.value);
                  setRangeError(null);
                }}
                className="font-mono-tabular min-h-[44px] w-full rounded-xl border border-slate-200 bg-[#F1F5F9] px-3.5 text-base font-semibold text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#070B14] dark:text-slate-100"
              />
            </label>
          </div>

          {rangeError && (
            <p role="alert" className="mt-3 text-xs font-medium text-rose-600 dark:text-rose-400">
              {rangeError}
            </p>
          )}

          <div
            className={`my-7 flex h-36 w-full flex-col items-center justify-center rounded-2xl border bg-[#F1F5F9] transition-transform dark:bg-[#070B14] ${
              rolling
                ? 'scale-[1.03] border-cyan-400/70'
                : 'scale-100 border-slate-200 dark:border-slate-800'
            }`}
          >
            <span
              className={`font-mono-tabular text-5xl font-bold tracking-tight transition-colors ${
                rolling
                  ? 'text-blue-600 dark:text-cyan-300'
                  : 'text-slate-900 dark:text-slate-50'
              }`}
            >
              {rangeValue !== null ? rangeValue : '?'}
            </span>
            {rolling && (
              <span className="mt-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
                Cycling numbers...
              </span>
            )}
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={rollAction}
        disabled={rolling}
        className="inline-flex min-h-[48px] items-center justify-center gap-2.5 whitespace-nowrap rounded-2xl bg-blue-600 px-8 py-3 text-base font-bold text-white shadow-lg shadow-blue-600/25 transition-all hover:bg-blue-500 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500"
      >
        {subMode === 'dice' ? (
          <Dices className="h-5 w-5" />
        ) : (
          <Hash className="h-5 w-5" />
        )}
        {rolling
          ? subMode === 'dice'
            ? 'Rolling...'
            : 'Cycling...'
          : subMode === 'dice'
            ? `Roll ${diceCount === 1 ? 'Die' : `${diceCount} Dice`}`
            : 'Generate Number'}
      </button>
    </div>
  );
}
