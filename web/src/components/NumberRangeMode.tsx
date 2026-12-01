import {useEffect, useRef, useState} from 'react';
import {Hash, Play, RotateCcw} from 'lucide-react';
import {randomIntInRange, validateRange} from '../logic/randomizer.ts';
import {useToolFullscreen} from './FullscreenContext.tsx';

interface NumberRangeModeProps {
  onResult: (result: string, detail: string) => void;
  onRollSound: () => void;
}

export function NumberRangeMode({onResult, onRollSound}: NumberRangeModeProps) {
  const isCompact = useToolFullscreen();
  const [minInput, setMinInput] = useState('1');
  const [maxInput, setMaxInput] = useState('100');
  const [rangeValue, setRangeValue] = useState<number | null>(null);
  const [rangeError, setRangeError] = useState<string | null>(null);
  const [cycling, setCycling] = useState(false);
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

  const generateNumber = () => {
    if (cycling) return;

    const validation = validateRange(minInput, maxInput);
    if (!validation.ok) {
      setRangeError(validation.error);
      return;
    }
    setRangeError(null);
    const {min, max} = validation.value;
    const picked = randomIntInRange(min, max);
    onRollSound();

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setRangeValue(picked);
      onResult(String(picked), `Range ${min} to ${max}`);
      return;
    }

    clearTimers();
    setCycling(true);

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
        setCycling(false);
        onResult(String(picked), `Range ${min} to ${max}`);
      }, 210);
      timersRef.current.push(t1, t2);
    }, 820);
    timersRef.current.push(stopFastTid);
  };

  const resetRange = () => {
    if (cycling) return;
    setRangeValue(null);
    setRangeError(null);
  };

  return (
    <div className="flex flex-col items-center py-4">
      <div className="flex w-full max-w-md flex-col items-center">
        <div className="grid w-full grid-cols-2 gap-3">
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400">
              {isCompact ? 'Min' : 'Minimum'}
            </span>
            <input
              type="number"
              value={minInput}
              disabled={cycling}
              onChange={(e) => {
                setMinInput(e.target.value);
                setRangeError(null);
              }}
              className={`font-mono-tabular w-full rounded-xl border border-slate-200 bg-[#F1F5F9] px-3.5 font-semibold text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#070B14] dark:text-slate-100 ${
                isCompact ? 'min-h-[38px] text-sm' : 'min-h-[44px] text-base'
              }`}
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400">
              {isCompact ? 'Max' : 'Maximum'}
            </span>
            <input
              type="number"
              value={maxInput}
              disabled={cycling}
              onChange={(e) => {
                setMaxInput(e.target.value);
                setRangeError(null);
              }}
              className={`font-mono-tabular w-full rounded-xl border border-slate-200 bg-[#F1F5F9] px-3.5 font-semibold text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#070B14] dark:text-slate-100 ${
                isCompact ? 'min-h-[38px] text-sm' : 'min-h-[44px] text-base'
              }`}
            />
          </label>
        </div>

        {rangeError && (
          <p role="alert" className="mt-3 text-xs font-medium text-rose-600 dark:text-rose-400">
            {rangeError}
          </p>
        )}

        <div
          className={`my-7 flex h-40 w-full flex-col items-center justify-center rounded-2xl border bg-[#F1F5F9] transition-transform dark:bg-[#070B14] ${
            cycling
              ? 'scale-[1.03] border-cyan-400/70'
              : 'scale-100 border-slate-200 dark:border-slate-800'
          }`}
        >
          <span
            className={`font-mono-tabular text-5xl font-bold tracking-tight transition-colors ${
              cycling
                ? 'text-blue-600 dark:text-cyan-300'
                : 'text-slate-900 dark:text-slate-50'
            }`}
          >
            {rangeValue !== null ? rangeValue : '?'}
          </span>
          {cycling && !isCompact && (
            <span className="mt-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
              Cycling numbers...
            </span>
          )}
        </div>
      </div>

      {isCompact ? (
        <div className="flex items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={generateNumber}
            disabled={cycling}
            aria-label="Generate random number"
            title="Start"
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-white shadow-md shadow-blue-600/25 transition-all hover:bg-blue-500 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-blue-500"
          >
            <Play className={`h-4 w-4 ${cycling ? 'animate-pulse' : ''}`} />
          </button>
          <button
            type="button"
            onClick={resetRange}
            disabled={cycling || rangeValue === null}
            aria-label="Reset generated number"
            title="Reset"
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-[#F1F5F9] text-slate-700 transition-colors hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-45 dark:border-slate-700 dark:bg-[#070B14] dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={generateNumber}
          disabled={cycling}
          className="inline-flex min-h-[48px] items-center justify-center gap-2.5 whitespace-nowrap rounded-2xl bg-blue-600 px-8 py-3 text-base font-bold text-white shadow-lg shadow-blue-600/25 transition-all hover:bg-blue-500 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500"
        >
          <Hash className="h-5 w-5" />
          {cycling ? 'Cycling...' : 'Generate Number'}
        </button>
      )}
    </div>
  );
}
