import {useEffect, useState, type FormEvent} from 'react';
import {
  Eye,
  EyeOff,
  ListChecks,
  Lock,
  Plus,
  RotateCcw,
  ShieldCheck,
  Shuffle,
  UserX,
  X,
} from 'lucide-react';
import {
  generateSecretPairs,
  validateOptionInput,
  type SecretPair,
} from '../logic/randomizer.ts';
import type {ExclusionPair} from '../logic/storage.ts';
import {useToolFullscreen} from './FullscreenContext.tsx';

interface SecretPairerModeProps {
  options: readonly string[];
  exclusions: readonly ExclusionPair[];
  onQuickAdd: (name: string) => void;
  onUpdateExclusions: (next: ExclusionPair[]) => void;
  onPairsGenerated: (participantCount: number) => void;
  onFlipSound: () => void;
  onOpenOptions: () => void;
}

type RevealModalState =
  | {step: 'confirm'; pair: SecretPair}
  | {step: 'revealed'; pair: SecretPair}
  | null;

export function SecretPairerMode({
  options,
  exclusions,
  onQuickAdd,
  onUpdateExclusions,
  onPairsGenerated,
  onFlipSound,
  onOpenOptions,
}: SecretPairerModeProps) {
  const isCompact = useToolFullscreen();
  const [exclusionsEnabled, setExclusionsEnabled] = useState(exclusions.length > 0);
  const [personA, setPersonA] = useState(options[0] ?? '');
  const [personB, setPersonB] = useState(options[1] ?? '');
  const [pairs, setPairs] = useState<SecretPair[] | null>(null);
  const [lockedGivers, setLockedGivers] = useState<Record<string, boolean>>({});
  const [modalState, setModalState] = useState<RevealModalState>(null);
  const [error, setError] = useState<string | null>(null);
  const [quickName, setQuickName] = useState('');
  const [quickError, setQuickError] = useState<string | null>(null);

  useEffect(() => {
    if (options.length >= 2) {
      if (!options.includes(personA)) setPersonA(options[0]);
      if (!options.includes(personB) || personB === personA) {
        setPersonB(options.find((o) => o !== options[0]) ?? options[1]);
      }
    }
  }, [options, personA, personB]);

  const handleAddExclusion = () => {
    if (!personA || !personB || personA === personB) {
      setError('Select two different participants to create an exclusion rule.');
      return;
    }
    const ka = personA.toLowerCase();
    const kb = personB.toLowerCase();
    const exists = exclusions.some(
      ([x, y]) =>
        (x.toLowerCase() === ka && y.toLowerCase() === kb) ||
        (x.toLowerCase() === kb && y.toLowerCase() === ka),
    );
    if (exists) {
      setError(`${personA} and ${personB} are already excluded from matching.`);
      return;
    }
    setError(null);
    onUpdateExclusions([...exclusions, [personA, personB]]);
  };

  const handleRemoveExclusion = (index: number) => {
    onUpdateExclusions(exclusions.filter((_, idx) => idx !== index));
    setError(null);
  };

  const handleGenerate = () => {
    const activeRules = exclusionsEnabled ? exclusions : [];
    const result = generateSecretPairs(options, activeRules);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setError(null);
    setPairs(result.pairs);
    setLockedGivers({});
    setModalState(null);
    onFlipSound();
    onPairsGenerated(result.pairs.length);
  };

  const handleResetPairs = () => {
    setPairs(null);
    setLockedGivers({});
    setModalState(null);
    setError(null);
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

  if (options.length < 3) {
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
          Add at least 3 participants
        </p>
        <p className="mt-1.5 max-w-sm text-sm text-slate-600 dark:text-slate-400">
          Secret Pairer uses your Shared Options List so nobody gets themselves and every exchange stays private.
        </p>
        <form onSubmit={handleQuickAdd} className="mt-5 flex w-full max-w-sm gap-2">
          <input
            type="text"
            value={quickName}
            onChange={(e) => {
              setQuickName(e.target.value);
              if (quickError) setQuickError(null);
            }}
            placeholder="Add participant name..."
            aria-label="Add participant name"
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

  return (
    <div className="flex flex-col gap-5">
      {/* Setup & Exclusion Rules */}
      {!pairs && (
        <>
          <div className={`flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-[#F1F5F9] dark:border-slate-800 dark:bg-[#070B14] ${isCompact ? 'p-3' : 'p-4'}`}>
            <div className="flex items-center gap-2">
              {isCompact && <UserX className="h-4 w-4 text-slate-500 dark:text-slate-400" />}
              <div>
                <p className={`font-bold text-slate-900 dark:text-slate-100 ${isCompact ? 'text-xs' : 'text-sm'}`}>
                  {isCompact ? 'Exclusions' : 'Exclusion Rules'}
                </p>
                {!isCompact && (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Prevent specific partners or spouses from drawing each other
                  </p>
                )}
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={exclusionsEnabled}
              aria-label="Toggle Exclusion Rules"
              onClick={() => setExclusionsEnabled((prev) => !prev)}
              className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                exclusionsEnabled ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-700'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                  exclusionsEnabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {exclusionsEnabled && (
            <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-[#F1F5F9] p-4 dark:border-slate-800 dark:bg-[#070B14]">
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="First excluded participant"
                  value={personA}
                  onChange={(e) => setPersonA(e.target.value)}
                  className="min-h-[42px] flex-1 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-[#0F172A] dark:text-slate-100"
                >
                  {options.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
                <span className="text-xs font-bold text-slate-400">cannot match</span>
                <select
                  aria-label="Second excluded participant"
                  value={personB}
                  onChange={(e) => setPersonB(e.target.value)}
                  className="min-h-[42px] flex-1 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-[#0F172A] dark:text-slate-100"
                >
                  {options.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleAddExclusion}
                  className="inline-flex min-h-[42px] items-center gap-1.5 whitespace-nowrap rounded-xl bg-slate-900 px-3.5 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500"
                >
                  <UserX className="h-3.5 w-3.5" />
                  Block Pair
                </button>
              </div>

              {exclusions.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {exclusions.map(([a, b], idx) => (
                    <div
                      key={`${a}-${b}-${idx}`}
                      className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-[#0F172A] dark:text-slate-200"
                    >
                      <span>
                        {a} ↔ {b}
                      </span>
                      <button
                        type="button"
                        aria-label={`Remove exclusion between ${a} and ${b}`}
                        onClick={() => handleRemoveExclusion(idx)}
                        className="text-slate-400 hover:text-rose-500"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  No exclusion pairs added yet. Select two names above and tap Block Pair.
                </p>
              )}
            </div>
          )}

          {error && (
            <p
              role="alert"
              className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs font-semibold text-rose-600 dark:text-rose-300"
            >
              {error}
            </p>
          )}

          {isCompact ? (
            <div className="flex items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={handleGenerate}
                aria-label="Generate secret pairs"
                title="Shuffle pairs"
                className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-white shadow-md shadow-blue-600/20 transition-all hover:bg-blue-500 active:scale-[0.97]"
              >
                <Shuffle className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={handleGenerate}
                  className="inline-flex min-h-[46px] items-center gap-2 whitespace-nowrap rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition-all hover:bg-blue-500"
                >
                  <Shuffle className="h-4 w-4" />
                  Generate Secret Pairs
                </button>

                <form onSubmit={handleQuickAdd} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={quickName}
                    onChange={(e) => {
                      setQuickName(e.target.value);
                      if (quickError) setQuickError(null);
                    }}
                    placeholder="Quick add name..."
                    aria-label="Quick add participant"
                    maxLength={80}
                    className="min-h-[42px] w-40 rounded-xl border border-slate-200 bg-[#F1F5F9] px-3 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#070B14] dark:text-slate-100 sm:w-48"
                  />
                  <button
                    type="submit"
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
        </>
      )}

      {/* Pass-and-Play Privacy Grid */}
      {pairs && (
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-[#F1F5F9] px-4 py-3 dark:border-slate-800 dark:bg-[#070B14]">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
              <ShieldCheck className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
              <span className="font-mono-tabular font-bold">
                {Object.values(lockedGivers).filter(Boolean).length}/{pairs.length}
              </span>
              {!isCompact && <span>checked.</span>}
            </div>
            <div className="flex items-center gap-2">
              {isCompact && (
                <button
                  type="button"
                  onClick={handleGenerate}
                  aria-label="Reshuffle pairs"
                  title="Shuffle"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white hover:bg-blue-500"
                >
                  <Shuffle className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                onClick={handleResetPairs}
                aria-label="Reset pairs"
                title="Reset"
                className={
                  isCompact
                    ? 'inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#0F172A] dark:text-slate-200 dark:hover:bg-slate-800'
                    : 'inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#0F172A] dark:text-slate-200 dark:hover:bg-slate-800'
                }
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {!isCompact && 'Reset Pairs'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
            {pairs.map((pair) => {
              const locked = Boolean(lockedGivers[pair.giver]);
              return (
                <button
                  key={pair.giver}
                  type="button"
                  onClick={() => setModalState({step: 'confirm', pair})}
                  className={`flex min-h-[104px] flex-col justify-between rounded-2xl border p-4 text-left transition-all ${
                    locked
                      ? 'border-slate-200 bg-[#F1F5F9]/70 text-slate-500 dark:border-slate-800 dark:bg-[#070B14]/60 dark:text-slate-400'
                      : 'border-blue-500/35 bg-white text-slate-900 shadow-sm hover:-translate-y-0.5 hover:border-blue-500 dark:border-cyan-500/35 dark:bg-[#070B14] dark:text-slate-100 dark:hover:border-cyan-400'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      {locked ? 'Checked & Locked' : 'Secret Match'}
                    </span>
                    {locked ? (
                      <Lock className="h-4 w-4 text-emerald-500 dark:text-cyan-400" />
                    ) : (
                      <Eye className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
                    )}
                  </div>
                  <p className="font-display mt-2 text-sm font-extrabold">
                    Tap to Reveal {pair.giver}&apos;s Match
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Privacy Confirmation & Reveal Dialog */}
      {modalState && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={() => setModalState(null)}
        >
          <div
            className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-2xl dark:border-slate-800 dark:bg-[#0F172A]"
            onClick={(e) => e.stopPropagation()}
          >
            {modalState.step === 'confirm' ? (
              <>
                <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-600/10 text-blue-600 dark:bg-cyan-500/15 dark:text-cyan-300">
                  <ShieldCheck className="h-6 w-6" />
                </div>
                <h2 className="font-display text-xl font-extrabold text-slate-900 dark:text-slate-50">
                  Are you {modalState.pair.giver}?
                </h2>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                  Make sure nobody else is looking at the screen before revealing your secret match!
                </p>
                <div className="mt-6 flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => setModalState(null)}
                    className="min-h-[44px] rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    Not me
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onFlipSound();
                      setModalState({step: 'revealed', pair: modalState.pair});
                    }}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-blue-600 px-5 py-2 text-sm font-bold text-white hover:bg-blue-500"
                  >
                    <Eye className="h-4 w-4" />
                    Reveal My Match
                  </button>
                </div>
              </>
            ) : (
              <>
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {modalState.pair.giver}, you are gifting to
                </p>
                <p className="font-display mt-3 rounded-2xl border border-blue-500/30 bg-blue-600/10 px-4 py-5 text-3xl font-extrabold text-blue-700 dark:border-cyan-400/30 dark:bg-cyan-500/10 dark:text-cyan-300">
                  {modalState.pair.recipient}
                </p>
                <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                  Lock this card before passing the device to the next person.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    const giver = modalState.pair.giver;
                    setLockedGivers((prev) => ({...prev, [giver]: true}));
                    setModalState(null);
                  }}
                  className="mt-5 inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500"
                >
                  <EyeOff className="h-4 w-4" />
                  Hide &amp; Lock
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
