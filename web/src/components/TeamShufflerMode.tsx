import {useEffect, useRef, useState} from 'react';
import {ListChecks, ListOrdered, RotateCcw, Shuffle, Users} from 'lucide-react';
import {
  SLICE_PALETTE,
  fisherYatesShuffle,
  splitIntoTeams,
} from '../logic/randomizer.ts';
import {useToolFullscreen} from './FullscreenContext.tsx';

interface TeamShufflerModeProps {
  options: readonly string[];
  onShuffleComplete: (summary: string, detail: string) => void;
  onShuffleSound: () => void;
  onTickSound: () => void;
  onOpenOptions: () => void;
}

const SHUFFLE_DURATION_MS = 2500;

export function TeamShufflerMode({
  options,
  onShuffleComplete,
  onShuffleSound,
  onTickSound,
  onOpenOptions,
}: TeamShufflerModeProps) {
  const isCompact = useToolFullscreen();
  const [subMode, setSubMode] = useState<'order' | 'teams'>('order');
  const [teamCount, setTeamCount] = useState(2);
  const [shuffling, setShuffling] = useState(false);
  const [orderedList, setOrderedList] = useState<string[]>(() =>
    fisherYatesShuffle(options),
  );
  const [teams, setTeams] = useState<string[][]>(() =>
    splitIntoTeams(options, 2),
  );
  const intervalRef = useRef<number | null>(null);
  const timeoutRef = useRef<number | null>(null);

  const clearTimers = () => {
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearTimers();
  }, []);

  useEffect(() => {
    setOrderedList(fisherYatesShuffle(options));
    setTeams(splitIntoTeams(options, teamCount));
  }, [options, teamCount]);

  const runShuffle = () => {
    if (options.length === 0 || shuffling) {
      return;
    }

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      onShuffleSound();
      if (subMode === 'order') {
        const next = fisherYatesShuffle(options);
        setOrderedList(next);
        onShuffleComplete(
          next.slice(0, 3).join(', ') + (next.length > 3 ? ` +${next.length - 3}` : ''),
          `Random order (${next.length} items)`,
        );
      } else {
        const nextTeams = splitIntoTeams(options, teamCount);
        setTeams(nextTeams);
        onShuffleComplete(
          `${teamCount} teams generated`,
          nextTeams.map((t, i) => `T${i + 1}: ${t.length}`).join(' · '),
        );
      }
      return;
    }

    clearTimers();
    setShuffling(true);
    onTickSound();

    intervalRef.current = window.setInterval(() => {
      onTickSound();
      if (subMode === 'order') {
        setOrderedList(fisherYatesShuffle(options));
      } else {
        setTeams(splitIntoTeams(options, teamCount));
      }
    }, 130);

    timeoutRef.current = window.setTimeout(() => {
      clearTimers();
      setShuffling(false);
      onShuffleSound();
      if (subMode === 'order') {
        const finalOrder = fisherYatesShuffle(options);
        setOrderedList(finalOrder);
        onShuffleComplete(
          finalOrder.slice(0, 3).join(', ') +
            (finalOrder.length > 3 ? ` +${finalOrder.length - 3}` : ''),
          `Random order (${finalOrder.length} items)`,
        );
      } else {
        const finalTeams = splitIntoTeams(options, teamCount);
        setTeams(finalTeams);
        onShuffleComplete(
          `${teamCount} teams generated`,
          finalTeams.map((t, i) => `T${i + 1}: ${t.length}`).join(' · '),
        );
      }
    }, SHUFFLE_DURATION_MS);
  };

  const resetOrder = () => {
    if (shuffling) return;
    setOrderedList([...options]);
    setTeams(splitIntoTeams(options, teamCount));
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
          Add participants or items to shuffle
        </p>
        <p className="mt-2 max-w-sm text-sm text-slate-600 dark:text-slate-400">
          Add names, upload a list, or load a preset in this tool&apos;s Options panel.
        </p>
        <button
          type="button"
          onClick={onOpenOptions}
          className="mt-5 min-h-[44px] whitespace-nowrap rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-500"
        >
          Add Team Options
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div
          role="tablist"
          aria-label="Shuffle view mode"
          className={
            isCompact
              ? 'inline-flex rounded-xl border border-slate-200 bg-[#F1F5F9] p-1 dark:border-slate-800 dark:bg-[#070B14]'
              : 'grid w-full grid-cols-2 rounded-xl border border-slate-200 bg-[#F1F5F9] p-1 dark:border-slate-800 dark:bg-[#070B14] sm:inline-flex sm:w-auto'
          }
        >
          <button
            type="button"
            role="tab"
            aria-selected={subMode === 'order'}
            aria-label="Random order"
            title="Random Order"
            disabled={shuffling}
            onClick={() => setSubMode('order')}
            className={`inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-xs font-semibold transition-colors ${
              isCompact ? 'min-h-[32px] px-3 py-1' : 'min-h-[42px] px-3 py-2 sm:px-4'
            } ${
              subMode === 'order'
                ? 'bg-white text-slate-900 shadow-sm dark:bg-[#0F172A] dark:text-slate-100'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            <ListOrdered className="h-4 w-4 shrink-0" />
            {!isCompact && 'Random Order'}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subMode === 'teams'}
            aria-label="Split into teams"
            title="Split into Teams"
            disabled={shuffling}
            onClick={() => setSubMode('teams')}
            className={`inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-xs font-semibold transition-colors ${
              isCompact ? 'min-h-[32px] px-3 py-1' : 'min-h-[42px] px-3 py-2 sm:px-4'
            } ${
              subMode === 'teams'
                ? 'bg-white text-slate-900 shadow-sm dark:bg-[#0F172A] dark:text-slate-100'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            <Users className="h-4 w-4 shrink-0" />
            {!isCompact && 'Split into Teams'}
          </button>
        </div>

        <div className={isCompact ? 'flex flex-wrap items-center gap-2' : 'flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center'}>
          {subMode === 'teams' && (
            <div className="flex items-center justify-between gap-2 sm:justify-start">
              {!isCompact && (
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Teams
                </span>
              )}
              <div className={isCompact ? 'inline-flex rounded-xl border border-slate-200 bg-[#F1F5F9] p-1 dark:border-slate-800 dark:bg-[#070B14]' : 'grid flex-1 grid-cols-5 rounded-xl border border-slate-200 bg-[#F1F5F9] p-1 dark:border-slate-800 dark:bg-[#070B14] sm:inline-flex sm:flex-none'}>
                {[2, 3, 4, 5, 6].map((n) => (
                  <button
                    key={n}
                    type="button"
                    disabled={shuffling}
                    onClick={() => setTeamCount(n)}
                    className={`rounded-lg px-2 text-xs font-semibold transition-colors ${
                      isCompact ? 'min-h-[32px] min-w-[30px]' : 'min-h-[38px] min-w-[36px] px-2.5'
                    } ${
                      teamCount === n
                        ? 'bg-white text-slate-900 shadow-sm dark:bg-[#0F172A] dark:text-slate-100'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
          )}

          {isCompact ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={runShuffle}
                disabled={shuffling}
                aria-label="Shuffle now"
                title="Shuffle"
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white shadow-md shadow-blue-600/20 transition-colors hover:bg-blue-500 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Shuffle className={`h-4 w-4 ${shuffling ? 'animate-spin' : ''}`} />
              </button>
              <button
                type="button"
                onClick={resetOrder}
                disabled={shuffling}
                aria-label="Reset order"
                title="Reset"
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-[#F1F5F9] text-slate-700 transition-colors hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-45 dark:border-slate-700 dark:bg-[#070B14] dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={runShuffle}
              disabled={shuffling}
              className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-blue-600/20 transition-colors hover:bg-blue-500 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
            >
              <Shuffle className={`h-4 w-4 shrink-0 ${shuffling ? 'animate-spin' : ''}`} />
              {shuffling ? 'Shuffling Names...' : 'Shuffle Now'}
            </button>
          )}
        </div>
      </div>

      {shuffling && !isCompact && (
        <p className="mb-3 text-xs font-semibold text-blue-600 dark:text-cyan-300">
          Shuffling names into final positions...
        </p>
      )}

      {subMode === 'order' ? (
        <ol
          className={`divide-y divide-slate-200/80 rounded-2xl border bg-[#F1F5F9] transition-all dark:divide-slate-800 dark:bg-[#070B14] ${
            shuffling
              ? 'scale-[0.99] border-cyan-400/60 opacity-90'
              : 'scale-100 border-slate-200 dark:border-slate-800'
          }`}
        >
          {orderedList.map((item, idx) => (
            <li
              key={`${item}-${idx}`}
              className="flex items-center gap-4 px-4 py-3.5 text-sm font-semibold text-slate-900 dark:text-slate-100"
            >
              <span className="font-mono-tabular w-7 text-xs font-semibold text-slate-500 dark:text-slate-400">
                {String(idx + 1).padStart(2, '0')}.
              </span>
              <span className="truncate">{item}</span>
            </li>
          ))}
        </ol>
      ) : (
        <div
          className={`grid grid-cols-1 gap-4 transition-all sm:grid-cols-2 lg:grid-cols-3 ${
            shuffling ? 'scale-[0.99] opacity-90' : 'scale-100 opacity-100'
          }`}
        >
          {teams.map((members, teamIdx) => {
            const color = SLICE_PALETTE[teamIdx % SLICE_PALETTE.length];
            return (
              <div
                key={teamIdx}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-[#F1F5F9] dark:border-slate-800 dark:bg-[#070B14]"
              >
                <div
                  className="flex items-center justify-between px-4 py-2.5 text-sm font-bold"
                  style={{backgroundColor: color.bg, color: color.fg}}
                >
                  <span>Team {teamIdx + 1}</span>
                  <span className="font-mono-tabular text-xs opacity-90">
                    {members.length} {members.length === 1 ? 'member' : 'members'}
                  </span>
                </div>
                <ul className="divide-y divide-slate-200/70 px-4 py-1 dark:divide-slate-800">
                  {members.length === 0 ? (
                    <li className="py-3 text-xs text-slate-500 dark:text-slate-400">
                      No members assigned
                    </li>
                  ) : (
                    members.map((member, mIdx) => (
                      <li
                        key={`${member}-${mIdx}`}
                        className="truncate py-2.5 text-sm font-medium text-slate-800 dark:text-slate-200"
                      >
                        {member}
                      </li>
                    ))
                  )}
                </ul>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
