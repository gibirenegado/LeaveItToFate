import {useEffect, useRef, useState} from 'react';
import {Check, Copy, Play, RotateCcw, Sparkles} from 'lucide-react';
import {
  PCSO_LOTTO_GAMES,
  generateLottoNumbers,
  randomIntInRange,
  type PcsoLottoGame,
} from '../logic/randomizer.ts';
import {useToolFullscreen} from './FullscreenContext.tsx';

interface PcsoLottoModeProps {
  onResult: (result: string, detail: string) => void;
  onTickSound: () => void;
  onCompleteSound: () => void;
}

const BALL_STYLES = [
  'from-blue-500 to-blue-700 border-blue-300/60 text-white',
  'from-cyan-400 to-cyan-600 border-cyan-200/70 text-slate-950',
  'from-indigo-500 to-indigo-700 border-indigo-300/60 text-white',
  'from-emerald-400 to-emerald-600 border-emerald-200/70 text-slate-950',
  'from-violet-500 to-violet-700 border-violet-300/60 text-white',
  'from-sky-400 to-sky-600 border-sky-200/70 text-slate-950',
];

export function PcsoLottoMode({
  onResult,
  onTickSound,
  onCompleteSound,
}: PcsoLottoModeProps) {
  const isCompact = useToolFullscreen();
  const [selectedGame, setSelectedGame] = useState<PcsoLottoGame>(PCSO_LOTTO_GAMES[0]);
  const [balls, setBalls] = useState<(number | null)[]>([null, null, null, null, null, null]);
  const [lockedCount, setLockedCount] = useState(0);
  const [drawing, setDrawing] = useState(false);
  const [copied, setCopied] = useState(false);

  const intervalRef = useRef<number | null>(null);
  const timeoutsRef = useRef<number[]>([]);

  const clearTimers = () => {
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    for (const id of timeoutsRef.current) {
      window.clearTimeout(id);
    }
    timeoutsRef.current = [];
  };

  useEffect(() => {
    return () => clearTimers();
  }, []);

  const handleSelectGame = (game: PcsoLottoGame) => {
    if (drawing) return;
    setSelectedGame(game);
    setBalls([null, null, null, null, null, null]);
    setLockedCount(0);
    setCopied(false);
  };

  const drawLotto = () => {
    if (drawing) return;
    const finalPick = generateLottoNumbers(selectedGame.maxNumber, selectedGame.pickCount);
    const formatted = finalPick.map((n) => String(n).padStart(2, '0')).join(' - ');
    setCopied(false);

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setBalls(finalPick);
      setLockedCount(6);
      onCompleteSound();
      onResult(formatted, selectedGame.name);
      return;
    }

    clearTimers();
    setDrawing(true);
    setLockedCount(0);
    let currentLocked = 0;

    intervalRef.current = window.setInterval(() => {
      setBalls((prev) =>
        prev.map((_, idx) =>
          idx < currentLocked
            ? finalPick[idx]
            : randomIntInRange(1, selectedGame.maxNumber),
        ),
      );
    }, 45);

    for (let step = 1; step <= 6; step++) {
      const tid = window.setTimeout(() => {
        currentLocked = step;
        setLockedCount(step);
        setBalls((prev) =>
          prev.map((val, idx) => (idx < step ? finalPick[idx] : val)),
        );
        if (step < 6) {
          onTickSound();
        } else {
          clearTimers();
          setBalls(finalPick);
          setDrawing(false);
          onCompleteSound();
          onResult(formatted, selectedGame.name);
        }
      }, 260 + step * 190);
      timeoutsRef.current.push(tid);
    }
  };

  const hasCompleteResult = !drawing && balls.every((b) => b !== null);
  const formattedResult = hasCompleteResult
    ? balls.map((n) => String(n).padStart(2, '0')).join(' - ')
    : null;

  const copyCombination = async () => {
    if (!formattedResult || typeof navigator === 'undefined' || !navigator.clipboard) {
      return;
    }
    try {
      await navigator.clipboard.writeText(`${selectedGame.name}: ${formattedResult}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const resetLotto = () => {
    if (drawing) return;
    setBalls([null, null, null, null, null, null]);
    setLockedCount(0);
    setCopied(false);
  };

  return (
    <div className="flex flex-col items-center py-3">
      {/* PCSO Game Variant Selector (6/42 up to 6/58) */}
      <div className="w-full">
        {!isCompact && (
          <p className="mb-2.5 text-center text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Select PCSO Lotto Draw (6/42 to 6/58)
          </p>
        )}
        <div
          role="radiogroup"
          aria-label="PCSO Lotto Game"
          className={
            isCompact
              ? 'mx-auto flex flex-wrap justify-center gap-1.5'
              : 'grid grid-cols-2 gap-2 sm:grid-cols-5'
          }
        >
          {PCSO_LOTTO_GAMES.map((game) => {
            const active = selectedGame.id === game.id;
            return (
              <button
                key={game.id}
                type="button"
                role="radio"
                aria-checked={active}
                disabled={drawing}
                onClick={() => handleSelectGame(game)}
                className={
                  isCompact
                    ? `min-h-[34px] rounded-xl border px-3 py-1 font-mono-tabular text-xs font-extrabold transition-all disabled:cursor-not-allowed disabled:opacity-60 ${
                        active
                          ? 'border-blue-600 bg-blue-600 text-white shadow-sm dark:border-cyan-400'
                          : 'border-slate-200 bg-[#F1F5F9] text-slate-700 dark:border-slate-800 dark:bg-[#070B14] dark:text-slate-300'
                      }`
                    : `flex min-h-[54px] flex-col items-center justify-center rounded-2xl border px-3 py-2 text-center transition-all disabled:cursor-not-allowed disabled:opacity-60 ${
                        active
                          ? 'border-blue-600 bg-blue-600 text-white shadow-md shadow-blue-600/25 dark:border-cyan-400 dark:bg-blue-600'
                          : 'border-slate-200 bg-[#F1F5F9] text-slate-700 hover:border-blue-400/60 hover:text-slate-900 dark:border-slate-800 dark:bg-[#070B14] dark:text-slate-300 dark:hover:border-cyan-500/50 dark:hover:text-white'
                      }`
                }
              >
                <span className="font-mono-tabular text-sm font-extrabold">{game.code}</span>
                {!isCompact && (
                  <span
                    className={`text-[10px] font-medium ${
                      active ? 'text-blue-100' : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {game.name.replace(` ${game.code}`, '')}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* 6 Lotto Balls Draw Stage */}
      <div className="my-7 w-full rounded-3xl border border-slate-200 bg-[#F1F5F9] p-5 dark:border-slate-800 dark:bg-[#070B14] sm:p-7">
        {!isCompact && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
              {selectedGame.name}
            </span>
            <span className="font-mono-tabular text-xs font-medium text-slate-500 dark:text-slate-400">
              6 unique numbers · 1–{selectedGame.maxNumber}
            </span>
          </div>
        )}

        <div className="grid grid-cols-3 justify-items-center gap-3 sm:grid-cols-6">
          {balls.map((num, idx) => {
            const isLocked = idx < lockedCount;
            const style = BALL_STYLES[idx % BALL_STYLES.length];
            return (
              <div
                key={idx}
                aria-label={`Ball ${idx + 1}${num !== null ? `: ${num}` : ''}`}
                className={`flex h-16 w-16 items-center justify-center rounded-full border-2 font-mono-tabular text-2xl font-extrabold shadow-lg transition-all duration-200 sm:h-18 sm:w-18 ${
                  num === null
                    ? 'border-dashed border-slate-300 bg-white text-slate-400 dark:border-slate-700 dark:bg-[#0F172A] dark:text-slate-500'
                    : `bg-gradient-to-br ${style} ${
                        isLocked || !drawing ? 'scale-100' : 'scale-95 opacity-85'
                      }`
                }`}
              >
                {num !== null ? String(num).padStart(2, '0') : '--'}
              </div>
            );
          })}
        </div>

        {!isCompact && (
          <div className="mt-5 flex min-h-[36px] flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 pt-3.5 dark:border-slate-800">
            {drawing ? (
              <p className="text-xs font-semibold text-blue-600 dark:text-cyan-300">
                Drawing ball {Math.min(lockedCount + 1, 6)} of 6...
              </p>
            ) : formattedResult ? (
              <>
                <p className="font-mono-tabular text-sm font-bold text-slate-900 dark:text-slate-100">
                  {formattedResult}
                </p>
                <button
                  type="button"
                  onClick={copyCombination}
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-[#0F172A] dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-500" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy Numbers
                    </>
                  )}
                </button>
              </>
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Tap Generate Lucky Pick to draw 6 sorted numbers.
              </p>
            )}
          </div>
        )}
      </div>

      {isCompact ? (
        <div className="flex items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={drawLotto}
            disabled={drawing}
            aria-label={`Draw ${selectedGame.code}`}
            title="Start"
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-white shadow-md shadow-blue-600/25 transition-all hover:bg-blue-500 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-blue-500"
          >
            <Play className={`h-4 w-4 ${drawing ? 'animate-pulse' : ''}`} />
          </button>
          <button
            type="button"
            onClick={resetLotto}
            disabled={drawing || balls.every((b) => b === null)}
            aria-label="Reset lotto draw"
            title="Reset"
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-[#F1F5F9] text-slate-700 transition-colors hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-45 dark:border-slate-700 dark:bg-[#070B14] dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
          {formattedResult && (
            <button
              type="button"
              onClick={copyCombination}
              aria-label="Copy lotto numbers"
              title="Copy"
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-[#F1F5F9] text-slate-700 transition-colors hover:bg-slate-200 dark:border-slate-700 dark:bg-[#070B14] dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {copied ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
            </button>
          )}
        </div>
      ) : (
        <button
          type="button"
          onClick={drawLotto}
          disabled={drawing}
          className="inline-flex min-h-[48px] items-center justify-center gap-2.5 whitespace-nowrap rounded-2xl bg-blue-600 px-8 py-3 text-base font-bold text-white shadow-lg shadow-blue-600/25 transition-all hover:bg-blue-500 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500"
        >
          <Sparkles className="h-5 w-5" />
          {drawing ? 'Drawing Balls...' : `Generate ${selectedGame.code} Pick`}
        </button>
      )}
    </div>
  );
}
